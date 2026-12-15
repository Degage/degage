import { getPlaySessionCookie } from '@/actions/play-connector/get-session-cookie';
import { fetchPlay } from '@/play-connector/client';
import { parseOwnedCars } from '@/play-connector/parsers/owned-cars.parser';
import { type OwnerWeekBlock, parseOwnerWeek } from '@/play-connector/parsers/owner-week.parser';

export type OwnedCar = {
  pcId: number;
  name: string;
  week?: OwnerWeekBlock[][] | null;
};

export async function readOwnedCars(userId: string, monday?: string): Promise<OwnedCar[]> {
  const { cookieHeader } = await getPlaySessionCookie(userId);
  const { html } = await fetchPlay('/cars', cookieHeader, { signal: AbortSignal.timeout(10_000) });
  const cars = parseOwnedCars(html);

  return Promise.all(
    cars.map(async (car) => {
      if (!monday) return car;
      try {
        const query = new URLSearchParams({ id: String(car.pcId), date: monday });
        const { html } = await fetchPlay(`/calendar/car/availablility?${query}`, cookieHeader, { signal: AbortSignal.timeout(10_000) });
        return { ...car, week: parseOwnerWeek(html, monday) };
      } catch {
        return { ...car, week: null };
      }
    }),
  );
}
