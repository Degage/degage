import { getPlaySessionCookie } from '@/actions/play-connector/get-session-cookie';
import { type CarCalendarRequest, type CarCalendarRide, carCalendarRequestSchema, carCalendarRideSchema } from '@/domain/car-calendar.model';
import { fetchPlay } from '@/play-connector/client';
import { calendarEventsPath, parseCalendarEvents } from '@/play-connector/parsers/calendar-events.parser';

export type CarCalendar = {
  available: boolean;
  rides: CarCalendarRide[];
};

const unavailable = (): CarCalendar => ({ available: false, rides: [] });

export const syncCarCalendar = async (userId: string, request: CarCalendarRequest): Promise<CarCalendar> => {
  const pcIds = [...new Set(carCalendarRequestSchema.parse(request).pcIds)];
  const { cookieHeader } = await getPlaySessionCookie(userId);
  const rides: CarCalendarRide[] = [];
  for (const carPcId of pcIds) {
    const { html } = await fetchPlay(calendarEventsPath(carPcId), cookieHeader);
    const events = parseCalendarEvents(html);
    if (!events.recognized) return unavailable();
    rides.push(
      ...events.rides.map((ride) =>
        carCalendarRideSchema.parse({
          carPcId,
          status: ride.status,
          startsAt: ride.startsAt,
          endsAt: ride.endsAt,
        }),
      ),
    );
  }
  return { available: true, rides };
};
