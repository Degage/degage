import { getPlaySessionCookie } from '@/actions/play-connector/get-session-cookie';
import { type CarCalendarRequest, type CarCalendarRide, carCalendarRequestSchema, carCalendarRideSchema } from '@/domain/car-calendar.model';
import { fetchPlay } from '@/play-connector/client';
import { calendarEventsPath, parseCalendarEvents } from '@/play-connector/parsers/calendar-events.parser';

export type CarCalendar = {
  available: boolean;
  rides: CarCalendarRide[];
};

const unavailable = (): CarCalendar => ({ available: false, rides: [] });

const fetchCarRides = async (carPcId: number, cookieHeader: string): Promise<CarCalendarRide[] | null> => {
  const { html } = await fetchPlay(calendarEventsPath(carPcId), cookieHeader);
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

export const syncCarCalendar = async (userId: string, request: CarCalendarRequest): Promise<CarCalendar> => {
  const [firstPcId, ...restPcIds] = [...new Set(carCalendarRequestSchema.parse(request).pcIds)];
  const { cookieHeader } = await getPlaySessionCookie(userId);

  const firstRides = await fetchCarRides(firstPcId, cookieHeader);
  if (!firstRides) return unavailable();

  const restRides = await Promise.all(restPcIds.map((carPcId) => fetchCarRides(carPcId, cookieHeader)));
  if (restRides.some((rides) => rides === null)) return unavailable();

  return {
    available: true,
    rides: [...firstRides, ...restRides.flatMap((rides) => rides ?? [])],
  };
};
