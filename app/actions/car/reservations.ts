import { fetchOwnedCars } from '@/actions/car/owned-cars';
import { getPlaySessionCookie } from '@/actions/play-connector/get-session-cookie';
import { format } from 'date-fns';
import { tz } from '@date-fns/tz';
import type { z } from 'zod';
import { toPlayPeriod } from '@/domain/car-search.model';
import { PLAY_TIME_ZONE } from '@/domain/play-connector.model';
import type {
  AttentionRide,
  IncomingRide,
  KilometerEntryContext,
  RecordedRide,
  UpcomingRide,
  reservationCancellationSchema,
  reservationDecisionSchema,
  reservationRequestSchema,
} from '@/domain/ride.model';
import { RESERVATION_TIMEOUT_MS, incomingRideSchema } from '@/domain/ride.model';
import { fetchPlay, postPlayUrlEncodedForm } from '@/play-connector/client';
import { getPlayConnectorBaseUrl } from '@/play-connector/config';
import { PlayConnectorError } from '@/play-connector/errors';
import { parsePlayProfileUserId } from '@/play-connector/parsers/profile-page.parser';
import { hasReservationForm, offersCancellationReason, offersReservationDecision } from '@/play-connector/parsers/reservation-forms.parser';
import { parseReservationsPage } from '@/play-connector/parsers/reservations.parser';
import {
  parseReservationCarDetails,
  parseTripDetails,
  tripHasDecision,
  tripIsCancelled,
  tripOffersCancellation,
  tripOffersDecision,
} from '@/play-connector/parsers/trip-details.parser';
import { parsePlayLocalDateTime } from '@/play-connector/play-local-time';
import { dbUserReadPcId } from '@/storage/user/user.read';

const pageSize = 6;
const playStatuses = {
  requested: 'REQUEST',
  confirmed: 'ACCEPTED',
  awaitingDetails: 'REQUEST_DETAILS',
  detailsRejected: 'DETAILS_REJECTED',
  readingsRecorded: 'DETAILS_PROVIDED|FINISHED',
} as const;
const attentionStatuses = ['awaitingDetails', 'detailsRejected'] as const;

async function resolveBorrowerPcId(userId: string, cookieHeader: string, signal?: AbortSignal) {
  const pcId = await dbUserReadPcId(userId);
  if (pcId) return String(pcId);
  const { html } = await fetchPlay('/profile', cookieHeader, { signal });
  const profilePcId = parsePlayProfileUserId(html);
  if (!profilePcId) throw new PlayConnectorError('fetch_failed', 'Unexpected Degapp profile page');
  return profilePcId;
}

async function fetchReservationPage<Status extends keyof typeof playStatuses>(
  cookieHeader: string,
  status: Status,
  page: number,
  {
    signal,
    borrowerPcId,
    reviewableCarIds,
    ownedCarIds,
    newestFirst = false,
  }: {
    signal?: AbortSignal;
    borrowerPcId?: string;
    reviewableCarIds?: ReadonlySet<number>;
    ownedCarIds?: ReadonlySet<number>;
    newestFirst?: boolean;
  } = {},
) {
  const query = new URLSearchParams({
    page: String(page),
    pageSize: '50',
    asc: newestFirst ? '0' : '1',
    orderBy: 'from',
    filter: `status=${playStatuses[status]}`,
  });
  const { html } = await fetchPlay(`/trips/page?${query}`, cookieHeader, { signal });
  return parseReservationsPage(html, status, { borrowerPcId, reviewableCarIds, ownedCarIds });
}

async function reservationRows(
  cookieHeader: string,
  from: Date,
  borrowerPcId: string,
  { until, nextOnly, signal }: { until?: Date; nextOnly?: boolean; signal?: AbortSignal } = {},
) {
  async function byStatus(status: UpcomingRide['status']) {
    const rows: UpcomingRide[] = [];
    let pages = 1;
    for (let page = 1; page <= pages; page++) {
      const result = await fetchReservationPage(cookieHeader, status, page, { signal, borrowerPcId });
      rows.push(...result.reservations.filter((row) => row.endsAt > from && (!until || row.startsAt < until)));
      if ((nextOnly && rows.length) || (until && result.reservations.some((ride) => ride.startsAt >= until))) break;
      pages = result.pages;
    }
    return rows;
  }
  const [accepted, pending] = await Promise.all([byStatus('confirmed'), byStatus('requested')]);
  return [...new Map([...pending, ...accepted].map((row) => [row.reservationPcId, row])).values()].sort(
    (a, b) => a.startsAt.getTime() - b.startsAt.getTime(),
  );
}

export async function reservationsInWindow(userId: string, from: Date, until: Date) {
  const { cookieHeader } = await getPlaySessionCookie(userId);
  return reservationRows(cookieHeader, from, await resolveBorrowerPcId(userId, cookieHeader), { until });
}

async function kilometerRideScope(userId: string, cookieHeader: string, context: KilometerEntryContext, signal?: AbortSignal) {
  if (context === 'owned') {
    const cars = await fetchOwnedCars(cookieHeader, signal);
    return { ownedCarIds: new Set(cars.map((car) => car.pcId)) };
  }
  return { borrowerPcId: await resolveBorrowerPcId(userId, cookieHeader, signal) };
}

export async function reservationsNeedingAttention(
  userId: string,
  page: number,
  signal?: AbortSignal,
  context: 'borrowed' | 'owned' = 'borrowed',
) {
  const { cookieHeader } = await getPlaySessionCookie(userId);
  const scope = await kilometerRideScope(userId, cookieHeader, context, signal);
  if (scope.ownedCarIds?.size === 0) return { reservations: [], hasMore: false };
  const end = page * pageSize;
  const byStatus = async (status: AttentionRide['status']) => {
    const rows: AttentionRide[] = [];
    let pages = 1;
    for (let upstreamPage = 1; upstreamPage <= pages && rows.length <= end; upstreamPage++) {
      const result = await fetchReservationPage(cookieHeader, status, upstreamPage, { signal, ...scope, newestFirst: true });
      rows.push(...result.reservations.filter((row) => context === 'borrowed' || row.canEnterKilometers));
      pages = result.pages;
    }
    return rows;
  };
  const [awaiting, rejected] = await Promise.all(attentionStatuses.map(byStatus));
  const rows = [...new Map([...awaiting, ...rejected].map((ride) => [ride.reservationPcId, ride])).values()].sort(
    (a, b) => b.startsAt.getTime() - a.startsAt.getTime(),
  );
  return { reservations: rows.slice(end - pageSize, end), hasMore: rows.length > end };
}

export async function reservationsWithKilometers(userId: string, page: number, signal: AbortSignal) {
  const { cookieHeader } = await getPlaySessionCookie(userId);
  const scope = await kilometerRideScope(userId, cookieHeader, 'recorded', signal);
  const end = page * pageSize;
  const rows: RecordedRide[] = [];
  let pages = 1;
  for (let upstreamPage = 1; upstreamPage <= pages && rows.length <= end; upstreamPage++) {
    const result = await fetchReservationPage(cookieHeader, 'readingsRecorded', upstreamPage, { signal, ...scope, newestFirst: true });
    rows.push(...result.reservations);
    pages = result.pages;
  }
  return { reservations: rows.slice(end - pageSize, end), hasMore: rows.length > end };
}

export async function findKilometerRide(userId: string, cookieHeader: string, id: number, context: KilometerEntryContext, signal: AbortSignal) {
  const scope = await kilometerRideScope(userId, cookieHeader, context, signal);
  if (scope.ownedCarIds?.size === 0) return null;
  const statuses = context === 'recorded' ? (['readingsRecorded'] as const) : attentionStatuses;
  const matches = await Promise.all(
    statuses.map(async (status) => {
      let pages = 1;
      for (let page = 1; page <= pages; page++) {
        const result = await fetchReservationPage(cookieHeader, status, page, { signal, ...scope, newestFirst: true });
        const ride = result.reservations.find((row) => row.reservationPcId === id);
        if (ride) {
          return ride.endsAt <= new Date() && (status === 'readingsRecorded' || ride.canEnterKilometers) ? ride : null;
        }
        pages = result.pages;
      }
      return null;
    }),
  );
  return matches.find((ride) => ride !== null) ?? null;
}

export async function incomingReservations(userId: string, page: number, requestSignal: AbortSignal) {
  const { cookieHeader } = await getPlaySessionCookie(userId);
  const signal = AbortSignal.any([requestSignal, AbortSignal.timeout(RESERVATION_TIMEOUT_MS)]);
  const cars = await fetchOwnedCars(cookieHeader, signal);
  const reviewableCarIds = new Set(cars.map((car) => car.pcId));
  const end = page * pageSize;
  const rows = new Map<number, IncomingRide>();
  let pages = reviewableCarIds.size ? 1 : 0;
  for (let upstreamPage = 1; upstreamPage <= pages && rows.size <= end; upstreamPage++) {
    const result = await fetchReservationPage(cookieHeader, 'requested', upstreamPage, { signal, reviewableCarIds });
    for (const row of result.reservations) rows.set(row.reservationPcId, incomingRideSchema.parse(row));
    pages = result.pages;
  }
  return { reservations: [...rows.values()].slice(end - pageSize, end), hasMore: rows.size > end };
}

export async function upcomingReservations(userId: string, nextOnly: boolean, page = 1, { includeDetails = true } = {}) {
  const { cookieHeader } = await getPlaySessionCookie(userId);
  const rows = await reservationRows(cookieHeader, new Date(), await resolveBorrowerPcId(userId, cookieHeader), { nextOnly });
  const start = nextOnly ? 0 : (page - 1) * pageSize;
  const end = start + (nextOnly ? 1 : pageSize);
  const cars = new Map<string, Promise<ReturnType<typeof parseReservationCarDetails> | null>>();
  function carDetails(path: string) {
    const cached = cars.get(path);
    if (cached) return cached;
    const result = fetchPlay(path, cookieHeader)
      .then(({ html }) => parseReservationCarDetails(html))
      .catch(() => null);
    cars.set(path, result);
    return result;
  }
  const reservations = await Promise.all(
    rows.slice(start, end).map(async (ride) => {
      try {
        const { html } = await fetchPlay(`/trip?id=${ride.reservationPcId}`, cookieHeader);
        const summary = { ...ride, canCancel: tripOffersCancellation(html, ride.reservationPcId) };
        if (!includeDetails) return { ...summary, details: null };
        const { carPath, ownerName, ownerPhone, remarks } = parseTripDetails(html);
        const car = carPath && (!ownerName || !ownerPhone) ? await carDetails(carPath) : null;
        const details = {
          ownerName: ownerName || car?.ownerName || '',
          ownerPhone: ownerPhone || car?.ownerPhone || '',
          remarks,
        };
        return {
          ...summary,
          details: details.ownerName || details.ownerPhone || details.remarks.length ? details : null,
        };
      } catch {
        return { ...ride, details: null };
      }
    }),
  );
  return { reservations, hasMore: !nextOnly && end < rows.length };
}

async function submitReservationForm(
  path: string,
  cookieHeader: string,
  fields: Record<string, string>,
  destination: string,
  signal: AbortSignal,
) {
  signal.throwIfAborted();
  try {
    const { status, location } = await postPlayUrlEncodedForm(path, cookieHeader, fields, signal);
    if (status === 400 || status === 409 || status === 422) return 'rejected';
    const base = getPlayConnectorBaseUrl();
    return status === 303 && location && URL.canParse(location, base) && new URL(location, base).href === new URL(destination, base).href
      ? 'submitted'
      : 'unverified';
  } catch {
    return 'unverified';
  }
}

export async function requestReservation(userId: string, input: z.output<typeof reservationRequestSchema>) {
  const from = parsePlayLocalDateTime(input.from);
  const until = parsePlayLocalDateTime(input.until);
  const zone = tz(PLAY_TIME_ZONE);
  if (
    !from ||
    !until ||
    from <= new Date() ||
    from >= until ||
    format(from, "yyyy-MM-dd'T'HH:mm", { in: zone }) !== input.from ||
    format(until, "yyyy-MM-dd'T'HH:mm", { in: zone }) !== input.until
  )
    return 'unavailable';

  const signal = AbortSignal.timeout(RESERVATION_TIMEOUT_MS);
  const { cookieHeader } = await getPlaySessionCookie(userId);
  const borrowerPcId = await resolveBorrowerPcId(userId, cookieHeader, signal);
  const findRide = async () =>
    (await reservationRows(cookieHeader, from, borrowerPcId, { until, signal })).find(
      (ride) => ride.carPcId === input.carPcId && ride.startsAt.getTime() === from.getTime() && ride.endsAt.getTime() === until.getTime(),
    );
  const existing = await findRide();
  if (existing) return { existingStatus: existing.status };

  const path = `/reservation/create?carId=${input.carPcId}`;
  const period = { from: toPlayPeriod(input.from), until: toPlayPeriod(input.until) };
  const { html } = await fetchPlay(`${path}&${new URLSearchParams(period)}`, cookieHeader, { signal });
  if (!hasReservationForm(html, path)) return 'unavailable';

  const result = await submitReservationForm(path, cookieHeader, { name: '', ...period, message: input.message }, '/trips', signal);
  if (result !== 'submitted') return result;
  try {
    return (await findRide())?.status ?? 'unverified';
  } catch {
    return 'unverified';
  }
}

export async function cancelReservation(userId: string, input: z.output<typeof reservationCancellationSchema>) {
  const signal = AbortSignal.timeout(RESERVATION_TIMEOUT_MS);
  const { cookieHeader } = await getPlaySessionCookie(userId);
  const now = new Date();
  const rows = await reservationRows(cookieHeader, now, await resolveBorrowerPcId(userId, cookieHeader, signal), { signal });
  const ride = rows.find((row) => row.reservationPcId === input.reservationPcId);
  if (!ride || ride.startsAt <= now) return 'unavailable';
  const tripPath = `/trip?id=${ride.reservationPcId}`;
  const trip = await fetchPlay(tripPath, cookieHeader, { signal });
  if (!tripOffersCancellation(trip.html, ride.reservationPcId)) return 'unavailable';

  // The generic Degapp cancellation link can choose a different flow. Only submit the captured early form.
  const path = `/reservation/cancelearly?id=${ride.reservationPcId}`;
  let html: string;
  try {
    ({ html } = await fetchPlay(path, cookieHeader, { redirect: 'manual', signal }));
  } catch (error) {
    if (error instanceof PlayConnectorError && error.status && error.status >= 300 && error.status < 500) return 'unavailable';
    throw error;
  }
  const cancelReason = `USER_EARLY_CANCEL_${input.reason}`;
  if (!offersCancellationReason(html, path, cancelReason)) return 'unavailable';

  const result = await submitReservationForm(path, cookieHeader, { cancelReason, remarks: input.remarks }, tripPath, signal);
  if (result !== 'submitted') return result;
  try {
    const updated = await fetchPlay(tripPath, cookieHeader, { signal });
    return tripIsCancelled(updated.html) ? 'cancelled' : 'unverified';
  } catch {
    return 'unverified';
  }
}

export async function decideReservation(userId: string, input: z.output<typeof reservationDecisionSchema>) {
  const signal = AbortSignal.timeout(RESERVATION_TIMEOUT_MS);
  const { cookieHeader } = await getPlaySessionCookie(userId);
  const cars = await fetchOwnedCars(cookieHeader, signal);
  if (!cars.length) return 'unavailable';

  const tripPath = `/trip?id=${input.reservationPcId}`;
  const formPath = `/reservation/aor?id=${input.reservationPcId}`;
  const status = input.decision === 'accepted' ? 'ACCEPTED' : 'REFUSED';
  const rejectReason = input.decision === 'declined' ? input.reason : '';
  try {
    const { html } = await fetchPlay(tripPath, cookieHeader, { redirect: 'manual', signal });
    const { carPath } = parseTripDetails(html);
    if (!cars.some(({ pcId }) => carPath === `/cars/view?id=${pcId}`)) return 'unavailable';
    if (tripHasDecision(html, input.decision)) return input.decision;
    if (!tripOffersDecision(html, input.reservationPcId)) return 'unavailable';

    const { html: form } = await fetchPlay(formPath, cookieHeader, { redirect: 'manual', signal });
    if (!offersReservationDecision(form, formPath, status, rejectReason)) return 'unavailable';
  } catch (error) {
    if (error instanceof PlayConnectorError && error.status && error.status >= 300 && error.status < 500) return 'unavailable';
    throw error;
  }

  signal.throwIfAborted();
  try {
    const result = await postPlayUrlEncodedForm(formPath, cookieHeader, { status, rejectReason, remarks: input.remarks }, signal);
    if (result.status === 400 || result.status === 422) return 'rejected';
  } catch {
    // The write may have reached Degapp even when the response did not come back.
  }

  try {
    const { html } = await fetchPlay(tripPath, cookieHeader, { redirect: 'manual', signal });
    if (tripHasDecision(html, input.decision)) return input.decision;
    const opposite = input.decision === 'accepted' ? 'declined' : 'accepted';
    return tripHasDecision(html, opposite) ? 'unavailable' : 'unverified';
  } catch {
    return 'unverified';
  }
}
