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
import { dbCarOnboardingFindByCarPcIds } from '@/storage/car-onboarding/car-onboarding.find-by-car-pc-ids';
import { dbCarUpsertByPcId } from '@/storage/car/car.upsert';

export const searchAvailableCars = async (userId: string, period: CarSearchPeriod): Promise<CarSearchResult[]> => {
  const validated = carSearchPeriodSchema.parse(period);
  const { cookieHeader } = await getPlaySessionCookie(userId);
  const path = calendarListPath(toPlayPeriod(validated.from), toPlayPeriod(validated.until), validated.limit);
  const { html } = await fetchPlay(path, cookieHeader);
  const available = parseCalendarList(html).slice(0, validated.limit);
  const links = await dbCarOnboardingFindByCarPcIds(available.map((car) => car.pcId));
  const linkByPcId = new Map(links.map((link) => [link.carPcId, link]));

  const results: CarSearchResult[] = [];
  for (const car of available) {
    const link = linkByPcId.get(car.pcId);
    const saved = await dbCarUpsertByPcId({
      pcId: car.pcId,
      name: car.name,
      ownerUserId: link?.ownerId ?? null,
      onboardingId: link?.id ?? null,
    });
    results.push(
      carSearchResultSchema.parse({
        id: saved.id,
        pcId: saved.pcId,
        name: saved.name,
        distanceKm: car.distanceKm,
        brandModel: car.brandModel,
        category: car.category,
        vehicleKind: car.vehicleKind,
        seats: car.seats,
        doors: car.doors,
        year: car.year,
        fuel: car.fuel,
        features: car.features,
      }),
    );
  }
  return results;
};
