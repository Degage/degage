import {
  type CarSearchPeriod,
  type CarSearchResult,
  carSearchPeriodSchema,
  carSearchResultSchema,
  toPlayPeriod,
} from '@/domain/car-search.model';
import { fetchPlay } from '@/play-connector/client';
import { CALENDAR_CARS_PATH, parseCalendarCars } from '@/play-connector/parsers/calendar-cars.parser';
import { calendarListPath, parseCalendarList } from '@/play-connector/parsers/calendar-list.parser';
import { CAR_PREFS_PATH, parseCarPrefs } from '@/play-connector/parsers/car-prefs.parser';
import { readFromPlay } from './read-from-play';

export const searchAvailableCars = async (userId: string, period: CarSearchPeriod, requestSignal?: AbortSignal): Promise<CarSearchResult[]> => {
  const validated = carSearchPeriodSchema.parse(period);
  const listPath = calendarListPath(toPlayPeriod(validated.from), toPlayPeriod(validated.until));

  return readFromPlay(userId, requestSignal, async (cookieHeader, signal) => {
    const [carsResponse, listResponse, prefsResponse] = await Promise.all([
      fetchPlay(CALENDAR_CARS_PATH, cookieHeader, { signal }),
      fetchPlay(listPath, cookieHeader, { signal }),
      fetchPlay(CAR_PREFS_PATH, cookieHeader, { signal }),
    ]);

    const { cars: available, complete } = parseCalendarList(listResponse.html);
    const availablePcIds = new Set(available.map((car) => car.pcId));
    const suggestedPcIds = new Set(available.slice(0, validated.limit).map((car) => car.pcId));
    const favouritePcIds = new Set(parseCarPrefs(prefsResponse.html));
    const allCars = parseCalendarCars(carsResponse.html);
    const nearestPcIds = new Set(allCars.slice(0, validated.limit).map((car) => car.pcId));

    return allCars
      .filter((car) => nearestPcIds.has(car.pcId) || suggestedPcIds.has(car.pcId) || favouritePcIds.has(car.pcId))
      .map((car) =>
        carSearchResultSchema.parse({
          ...car,
          isAvailable: availablePcIds.has(car.pcId) ? true : complete ? false : null,
          isFavourite: favouritePcIds.has(car.pcId),
        }),
      );
  });
};
