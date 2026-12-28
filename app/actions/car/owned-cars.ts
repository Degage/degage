import { fetchPlay } from '@/play-connector/client';
import { isPlaySessionExpired } from '@/play-connector/errors';
import { parseOwnedCars } from '@/play-connector/parsers/owned-cars.parser';
import { type OwnerWeekBlock, parseOwnerWeek } from '@/play-connector/parsers/owner-week.parser';
import { readFromPlay } from './read-from-play';

export type OwnedCar = {
  pcId: number;
  name: string;
  week?: OwnerWeekBlock[][] | null;
};

export async function fetchOwnedCars(cookieHeader: string, signal = AbortSignal.timeout(10_000)) {
  const { html } = await fetchPlay('/cars', cookieHeader, { signal });
  return parseOwnedCars(html);
}

export async function readOwnedCars(userId: string, monday?: string, requestSignal?: AbortSignal): Promise<OwnedCar[]> {
  return readFromPlay(userId, requestSignal, async (cookieHeader, signal) => {
    const cars = await fetchOwnedCars(cookieHeader, signal);
    if (!monday) return cars;

    return Promise.all(
      cars.map(async (car) => {
        try {
          const query = new URLSearchParams({ id: String(car.pcId), date: monday });
          const { html } = await fetchPlay(`/calendar/car/availablility?${query}`, cookieHeader, { signal });
          return { ...car, week: parseOwnerWeek(html, monday) };
        } catch (error) {
          if (isPlaySessionExpired(error)) throw error;
          return { ...car, week: null };
        }
      }),
    );
  });
}
