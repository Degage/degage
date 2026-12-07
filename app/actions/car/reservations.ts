import { getPlaySessionCookie } from '@/actions/play-connector/get-session-cookie';
import type { UpcomingRide } from '@/domain/ride.model';
import { fetchPlay } from '@/play-connector/client';
import { parseReservationsPage } from '@/play-connector/parsers/reservations.parser';

import { parseReservationCarDetails, parseTripDetails } from '@/play-connector/parsers/trip-details.parser';

const pageSize = 6;

async function reservationRows(cookieHeader: string, from: Date, until?: Date, nextOnly = false) {
  async function byStatus(status: UpcomingRide['status']) {
    const rows: UpcomingRide[] = [];
    let pages = 1;
    for (let page = 1; page <= pages; page++) {
      const query = new URLSearchParams({
        page: String(page),
        pageSize: '50',
        asc: '1',
        orderBy: 'from',
        filter: `status=${status === 'requested' ? 'REQUEST' : 'ACCEPTED'}`,
      });
      const { html } = await fetchPlay(`/trips/page?${query}`, cookieHeader);
      const result = parseReservationsPage(html, status);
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
  return reservationRows(cookieHeader, from, until);
}

export async function upcomingReservations(userId: string, nextOnly: boolean, page = 1) {
  const { cookieHeader } = await getPlaySessionCookie(userId);
  const rows = await reservationRows(cookieHeader, new Date(), undefined, nextOnly);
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
        const { carPath, ownerName, ownerPhone, remarks } = parseTripDetails(html);
        const car = carPath && (!ownerName || !ownerPhone) ? await carDetails(carPath) : null;
        const details = {
          ownerName: ownerName || car?.ownerName || '',
          ownerPhone: ownerPhone || car?.ownerPhone || '',
          remarks,
        };
        return { ...ride, details: details.ownerName || details.ownerPhone || details.remarks.length ? details : null };
      } catch {
        return { ...ride, details: null };
      }
    }),
  );
  return { reservations, hasMore: !nextOnly && end < rows.length };
}
