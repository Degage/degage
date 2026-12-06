import { carOnboardingUserInfoInputSchema } from '@/domain/car-onboarding.model';
import type { UserWithRole } from '@/domain/better-auth-role.model';
import {
  assertCarOnboardingNotConfirmedForOwner,
  assertCarOnboardingNotLocked,
  assertCarOnboardingPartialUpdateAllowed,
} from '@/actions/car-onboarding/preparation';
import { readCarOnboarding } from '@/actions/car-onboarding/read';
import { saveCarOnboardingWithPreparationCheck } from '@/actions/car-onboarding/save-with-preparation';

export const updateCarOnboardingUserInfo = async (id: string, body: unknown, user: UserWithRole): Promise<void> => {
  const existing = await readCarOnboarding(id);
  await assertCarOnboardingPartialUpdateAllowed(existing, user);
  assertCarOnboardingNotLocked(existing);
  await assertCarOnboardingNotConfirmedForOwner(existing, user);
  const parsed = carOnboardingUserInfoInputSchema.parse(body);
  const merged = { ...existing, ...parsed };
  await saveCarOnboardingWithPreparationCheck(merged);
};
