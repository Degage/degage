import {
  type CarSearchPeriod,
  type CarSearchResult,
  carSearchPeriodSchema,
  carSearchResultSchema,
  toPlayPeriod,
} from '@/domain/car-search.model';
import { getPlaySessionCookie } from '@/actions/play-connector/get-session-cookie';
import { fetchPlay } from '@/play-connector/client';
import { calendarListPath, parseCalendarList } from '@/play-connector/parsers/calendar-list.parser';

export const searchAvailableCars = async (userId: string, period: CarSearchPeriod): Promise<CarSearchResult[]> => {
  const validated = carSearchPeriodSchema.parse(period);
  const { cookieHeader } = await getPlaySessionCookie(userId);
  const path = calendarListPath(toPlayPeriod(validated.from), toPlayPeriod(validated.until), validated.limit);
  const { html } = await fetchPlay(path, cookieHeader);
  return parseCalendarList(html)
    .slice(0, validated.limit)
    .map((car) => carSearchResultSchema.parse(car));
};
