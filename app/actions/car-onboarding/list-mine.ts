import { carOnboardingFilterSchema, CarOnboardingSortColumns } from '@/domain/car-onboarding.filter';
import type { CarOnboarding } from '@/domain/car-onboarding.model';
import { SortOrder } from '@/domain/utils';
import { dbCarOnboardingSearch } from '@/storage/car-onboarding/car-onboarding.search';

const MAX_OWN_ONBOARDINGS = 20;

export const listMyCarOnboardings = async (user: { id: string }): Promise<CarOnboarding[]> => {
  const filter = carOnboardingFilterSchema.parse({
    ownerIds: [user.id],
    take: MAX_OWN_ONBOARDINGS,
    sortBy: CarOnboardingSortColumns.UPDATED_AT,
    sortOrder: SortOrder.DESC,
  });
  const page = await dbCarOnboardingSearch(filter);
  return page.records;
};
