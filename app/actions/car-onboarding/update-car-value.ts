import { callerHasPermission } from '@/actions/user/caller-has-permission';
import { Permission } from '@/domain/permission.model';
import { CarOnboardingCarValueStatus, carOnboardingCarValueCounterInputSchema } from '@/domain/car-onboarding.model';
import type { UserWithRole } from '@/domain/better-auth-role.model';
import {
  assertCarOnboardingNotConfirmedForOwner,
  assertCarOnboardingNotLocked,
  assertCarOnboardingPartialUpdateAllowed,
  assertCarValueStatusIsProposal,
} from '@/actions/car-onboarding/preparation';
import { notifyCarOnboardingCarValueCounter } from '@/actions/car-onboarding/notify-notification-emails';
import { readCarOnboarding } from '@/actions/car-onboarding/read';
import { saveCarOnboardingWithPreparationCheck } from '@/actions/car-onboarding/save-with-preparation';

export const updateCarOnboardingCarValue = async (id: string, body: unknown, user: UserWithRole): Promise<void> => {
  const existing = await readCarOnboarding(id);
  await assertCarOnboardingPartialUpdateAllowed(existing, user);
  assertCarOnboardingNotLocked(existing);
  await assertCarOnboardingNotConfirmedForOwner(existing, user);
  assertCarValueStatusIsProposal(existing);
  const parsed = carOnboardingCarValueCounterInputSchema.parse(body);
  const merged = {
    ...existing,
    ...parsed,
    carValueStatus: CarOnboardingCarValueStatus.COUNTER,
  };
  const saved = await saveCarOnboardingWithPreparationCheck(merged);
  if (!(await callerHasPermission(user, Permission.ADMIN))) {
    await notifyCarOnboardingCarValueCounter(saved);
  }
};
