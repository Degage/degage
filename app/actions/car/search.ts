import {
  type CarSearchPeriod,
  type CarSearchResult,
  carSearchPeriodSchema,
  carSearchResultSchema,
  toPlayPeriod,
} from '@/domain/car-search.model';
import { carReadSignal } from './read-signal';
import { getPlaySessionCookie } from '@/actions/play-connector/get-session-cookie';
import { fetchPlay } from '@/play-connector/client';
import { CALENDAR_CARS_PATH, parseCalendarCars } from '@/play-connector/parsers/calendar-cars.parser';
import { calendarListPath, parseCalendarList } from '@/play-connector/parsers/calendar-list.parser';
import { CAR_PREFS_PATH, parseCarPrefs } from '@/play-connector/parsers/car-prefs.parser';

export const searchAvailableCars = async (userId: string, period: CarSearchPeriod, requestSignal?: AbortSignal): Promise<CarSearchResult[]> => {
  const signal = carReadSignal(requestSignal);
  const validated = carSearchPeriodSchema.parse(period);
  const { cookieHeader } = await getPlaySessionCookie(userId);
  const listPath = calendarListPath(toPlayPeriod(validated.from), toPlayPeriod(validated.until), validated.limit);

  const [carsResponse, listResponse, prefsResponse] = await Promise.all([
    fetchPlay(CALENDAR_CARS_PATH, cookieHeader, { signal }),
    fetchPlay(listPath, cookieHeader, { signal }),
    fetchPlay(CAR_PREFS_PATH, cookieHeader, { signal }),
  ]);

  const availablePcIds = new Set(
    parseCalendarList(listResponse.html)
      .slice(0, validated.limit)
      .map((car) => car.pcId),
  );
  const favouritePcIds = new Set(parseCarPrefs(prefsResponse.html));
  const allCars = parseCalendarCars(carsResponse.html);
  const nearestPcIds = new Set(allCars.slice(0, validated.limit).map((car) => car.pcId));

  return allCars
    .filter((car) => nearestPcIds.has(car.pcId) || availablePcIds.has(car.pcId) || favouritePcIds.has(car.pcId))
    .map((car) =>
      carSearchResultSchema.parse({
        ...car,
        isAvailable: availablePcIds.has(car.pcId),
        isFavourite: favouritePcIds.has(car.pcId),
      }),
    );
};
