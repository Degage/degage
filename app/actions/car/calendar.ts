import { getPlaySessionCookie } from '@/actions/play-connector/get-session-cookie';
import { type CarCalendarRequest, type CarCalendarRide, carCalendarRequestSchema } from '@/domain/car-calendar.model';
import { fetchPlay } from '@/play-connector/client';
import { type ParsedCarRide, calendarEventsPath, parseCalendarEvents } from '@/play-connector/parsers/calendar-events.parser';
import { dbRideReplaceForCar } from '@/storage/ride/ride.replace-for-car';
import { type CarIdentity, dbCarFindByPcIds } from '@/storage/car/car.find-by-pc-ids';
import { dbUserFindIdsByPcIds } from '@/storage/user/user.find-by-pc-ids';

export type CarCalendar = {
  available: boolean;
  cars: CarIdentity[];
  rides: CarCalendarRide[];
};

const unavailable = (): CarCalendar => ({ available: false, cars: [], rides: [] });

export const syncCarCalendar = async (userId: string, request: CarCalendarRequest): Promise<CarCalendar> => {
  const pcIds = [...new Set(carCalendarRequestSchema.parse(request).pcIds)];
  const known = await dbCarFindByPcIds(pcIds);
  const byPcId = new Map(known.map((car) => [car.pcId, car]));
  const cars = pcIds.flatMap((pcId) => {
    const car = byPcId.get(pcId);
    return car ? [car] : [];
  });
  if (cars.length === 0) return unavailable();

  const { cookieHeader } = await getPlaySessionCookie(userId);
  const parsed: { car: CarIdentity; rides: ParsedCarRide[] }[] = [];
  for (const car of cars) {
    const { html } = await fetchPlay(calendarEventsPath(car.pcId), cookieHeader);
    const events = parseCalendarEvents(html);
    if (!events.recognized) return unavailable();
    parsed.push({ car, rides: events.rides });
  }

  const userPcIds = [...new Set(parsed.flatMap((item) => item.rides.flatMap((ride) => (ride.userPcId ? [ride.userPcId] : []))))];
  const borrowers = await dbUserFindIdsByPcIds(userPcIds);
  const borrowerByPcId = new Map(borrowers.map((borrower) => [borrower.pcId, borrower.id]));

  const rides: CarCalendarRide[] = [];
  for (const item of parsed) {
    const saved = await dbRideReplaceForCar(
      item.car.id,
      item.rides.map((ride) => ({
        carId: item.car.id,
        borrowerId: ride.userPcId ? (borrowerByPcId.get(ride.userPcId) ?? null) : null,
        status: ride.status,
        startsAt: ride.startsAt,
        endsAt: ride.endsAt,
        reservationPcId: ride.reservationPcId,
      })),
    );
    rides.push(
      ...saved.flatMap((ride) =>
        ride.id ? [{ id: ride.id, carId: ride.carId, status: ride.status, startsAt: ride.startsAt, endsAt: ride.endsAt }] : [],
      ),
    );
  }

  return { available: true, cars, rides };
};
