import { getPlaySessionCookie } from '@/actions/play-connector/get-session-cookie';
import { type CarCalendarRequest, type CarCalendarRide, carCalendarRequestSchema, carCalendarRideSchema } from '@/domain/car-calendar.model';
import { carReadSignal } from './read-signal';
import { fetchPlay } from '@/play-connector/client';
import { calendarEventsPath, parseCalendarEvents } from '@/play-connector/parsers/calendar-events.parser';

export type CarCalendar = {
  available: boolean;
  rides: CarCalendarRide[];
};

const unavailable = (): CarCalendar => ({ available: false, rides: [] });

const fetchCarRides = async (carPcId: number, cookieHeader: string, signal: AbortSignal): Promise<CarCalendarRide[] | null> => {
  const { html } = await fetchPlay(calendarEventsPath(carPcId), cookieHeader, { signal });
  const events = parseCalendarEvents(html);
  if (!events.recognized) return null;
  return events.rides.map((ride) =>
    carCalendarRideSchema.parse({
      carPcId,
      status: ride.status,
      startsAt: ride.startsAt,
      endsAt: ride.endsAt,
    }),
  );
};

export const syncCarCalendar = async (userId: string, request: CarCalendarRequest, requestSignal?: AbortSignal): Promise<CarCalendar> => {
  const signal = carReadSignal(requestSignal);
  const [firstPcId, ...restPcIds] = [...new Set(carCalendarRequestSchema.parse(request).pcIds)];
  const { cookieHeader } = await getPlaySessionCookie(userId);

  const firstRides = await fetchCarRides(firstPcId, cookieHeader, signal);
  if (!firstRides) return unavailable();

  const restRides = await Promise.all(restPcIds.map((carPcId) => fetchCarRides(carPcId, cookieHeader, signal)));
  if (restRides.some((rides) => rides === null)) return unavailable();

  return {
    available: true,
    rides: [...firstRides, ...restRides.flatMap((rides) => rides ?? [])],
  };
};
