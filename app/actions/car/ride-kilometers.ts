import { getPlaySessionCookie } from '@/actions/play-connector/get-session-cookie';
import type { KilometerEntryContext, RideKilometerForm, RideKilometerRequest } from '@/domain/ride-kilometers.model';
import { RESERVATION_TIMEOUT_MS } from '@/domain/ride.model';
import { fetchPlay, postPlayMultipartForm, postPlayUrlEncodedForm } from '@/play-connector/client';
import { PlayConnectorError } from '@/play-connector/errors';
import { parseBorrowerTariff, parseRecordedKilometers, parseRideKilometerForm } from '@/play-connector/parsers/ride-kilometers.parser';
import { fetchOwnedCars } from './owned-cars';
import { findKilometerRide } from './reservations';

async function openKilometerForm(cookieHeader: string, id: number, signal: AbortSignal) {
  try {
    const { html } = await fetchPlay(`/trip/edit?id=${id}`, cookieHeader, { redirect: 'manual', signal });
    return parseRideKilometerForm(html, id);
  } catch (error) {
    if (error instanceof PlayConnectorError && error.status && error.status >= 300 && error.status < 500) return null;
    throw error;
  }
}

async function borrowerTariff(cookieHeader: string, carId: number, signal: AbortSignal) {
  try {
    const cars = await fetchOwnedCars(cookieHeader, signal);
    if (cars.some((car) => car.pcId === carId)) return null;
    const { html } = await fetchPlay(`/cars/view?id=${carId}`, cookieHeader, { redirect: 'manual', signal });
    return parseBorrowerTariff(html);
  } catch {
    return null;
  }
}

async function currentReadings(cookieHeader: string, id: number, signal: AbortSignal) {
  const { html } = await fetchPlay(`/trip?id=${id}`, cookieHeader, { redirect: 'manual', signal });
  return parseRecordedKilometers(html);
}

export async function readRideKilometerForm(
  userId: string,
  id: number,
  context: KilometerEntryContext,
  requestSignal: AbortSignal,
): Promise<RideKilometerForm | null> {
  const signal = AbortSignal.any([requestSignal, AbortSignal.timeout(RESERVATION_TIMEOUT_MS)]);
  const { cookieHeader } = await getPlaySessionCookie(userId);
  const ride = await findKilometerRide(userId, cookieHeader, id, context, signal);
  if (!ride) return null;
  const [form, tariff] = await Promise.all([
    context === 'recorded'
      ? currentReadings(cookieHeader, id, signal).then(({ readings }) => (readings ? { ...readings, mode: 'recorded' as const } : null))
      : openKilometerForm(cookieHeader, id, signal),
    context !== 'owned' && ride.carPcId ? borrowerTariff(cookieHeader, ride.carPcId, signal) : null,
  ]);
  return form ? { ...form, tariff } : null;
}

export async function saveRideKilometers(userId: string, id: number, input: RideKilometerRequest) {
  const signal = AbortSignal.timeout(RESERVATION_TIMEOUT_MS);
  const { cookieHeader } = await getPlaySessionCookie(userId);
  const ride = await findKilometerRide(userId, cookieHeader, id, input.context, signal);
  if (!ride) return 'unavailable';
  const before = await currentReadings(cookieHeader, id, signal);
  const form = await openKilometerForm(cookieHeader, id, signal);
  if (!form || form.mode !== input.mode || form.startKm !== input.previous.startKm || form.endKm !== input.previous.endKm) return 'unavailable';
  if (form.mode === 'new' && !input.noDamage) return 'rejected';

  const { startKm, endKm } = input.readings;
  const fields = { startKm: String(startKm), endKm: String(endKm) };
  signal.throwIfAborted();
  try {
    const response =
      form.mode === 'new'
        ? await postNewRide(cookieHeader, id, fields, signal)
        : await postPlayUrlEncodedForm(`/trip/edit?id=${id}`, cookieHeader, fields, signal);
    if ([400, 409, 422].includes(response.status)) return 'rejected';
  } catch {
    // The upstream write may have succeeded before the connection failed.
  }

  try {
    const after = await currentReadings(cookieHeader, id, signal);
    const matches = after.readings?.startKm === startKm && after.readings.endKm === endKm;
    const changed = before.readings?.startKm !== startKm || before.readings?.endKm !== endKm || before.status !== after.status;
    return matches && changed ? 'saved' : 'unverified';
  } catch {
    return 'unverified';
  }
}

function postNewRide(cookieHeader: string, id: number, readings: Record<string, string>, signal: AbortSignal) {
  const form = new FormData();
  const fields = { ...readings, damaged: 'false', amount: '', km: '0', fuelAmount: '' };
  for (const [name, value] of Object.entries(fields)) form.append(name, value);
  return postPlayMultipartForm(`/trip/new?id=${id}`, cookieHeader, form, signal);
}
