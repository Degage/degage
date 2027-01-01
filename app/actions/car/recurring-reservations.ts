import { getPlaySessionCookie } from '@/actions/play-connector/get-session-cookie';
import {
  type RecurringReservation,
  type RecurringReservationRequest,
  recurringReservationDateLimits,
} from '@/domain/recurring-reservation.model';
import { RESERVATION_TIMEOUT_MS } from '@/domain/ride.model';
import {
  fetchActiveRecurringReservations,
  submitRecurringCancellation,
  submitRecurringReservation,
} from '@/play-connector/recurring-reservations';
import { fetchOwnedCars } from './owned-cars';

async function getOwnerCookie(userId: string, carId: number, signal: AbortSignal) {
  const { cookieHeader } = await getPlaySessionCookie(userId);
  const cars = await fetchOwnedCars(cookieHeader, signal);
  return cars.some((car) => car.pcId === carId) ? cookieHeader : null;
}

export async function listRecurringReservations(userId: string, carId: number, signal: AbortSignal) {
  const deadline = AbortSignal.any([signal, AbortSignal.timeout(RESERVATION_TIMEOUT_MS)]);
  const cookie = await getOwnerCookie(userId, carId, deadline);
  return cookie ? fetchActiveRecurringReservations(cookie, carId, deadline) : null;
}

export async function createRecurringReservation(userId: string, carId: number, input: RecurringReservationRequest) {
  const { today, latestStart, latestEnd } = recurringReservationDateLimits();
  if (input.startDate < today || input.startDate > latestStart || input.endDate > latestEnd) return 'invalid';

  const signal = AbortSignal.timeout(RESERVATION_TIMEOUT_MS);
  const cookie = await getOwnerCookie(userId, carId, signal);
  if (!cookie) return 'unavailable';
  const sameSeries = (row: RecurringReservation) =>
    row.name === input.name &&
    row.startDate === input.startDate &&
    row.endDate === input.endDate &&
    row.startTime === input.startTime &&
    row.endTime === input.endTime &&
    row.intervalWeeks === input.intervalWeeks &&
    row.weekdays.length === input.weekdays.length &&
    input.weekdays.every((day) => row.weekdays.includes(day));

  if ((await fetchActiveRecurringReservations(cookie, carId, signal)).some(sameSeries)) return 'saved';
  const result = await submitRecurringReservation(cookie, carId, input, signal).catch(() => 'unconfirmed' as const);
  if (result === 'conflict' || result === 'rejected') return result;

  const active = await fetchActiveRecurringReservations(cookie, carId, signal).catch(() => null);
  return active?.some(sameSeries) ? 'saved' : 'unconfirmed';
}

export async function cancelRecurringReservation(userId: string, carId: number, id: number) {
  const signal = AbortSignal.timeout(RESERVATION_TIMEOUT_MS);
  const cookie = await getOwnerCookie(userId, carId, signal);
  if (!cookie) return 'unavailable';
  const active = await fetchActiveRecurringReservations(cookie, carId, signal);
  if (!active.some((reservation) => reservation.id === id)) return 'unavailable';

  const result = await submitRecurringCancellation(cookie, id, signal).catch(() => 'unconfirmed' as const);
  if (result === 'rejected') return result;
  const remaining = await fetchActiveRecurringReservations(cookie, carId, signal).catch(() => null);
  return remaining && !remaining.some((reservation) => reservation.id === id) ? 'cancelled' : 'unconfirmed';
}
