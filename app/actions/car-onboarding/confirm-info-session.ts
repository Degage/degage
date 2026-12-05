import { callerHasPermission } from '@/actions/user/caller-has-permission';
import { Permission } from '@/domain/permission.model';
import { CarOnboardingInfoSessionStatus } from '@/domain/car-onboarding.model';
import type { UserWithRole } from '@/domain/better-auth-role.model';
import { CarOnboardingForbiddenError } from '@/actions/car-onboarding/car-onboarding-forbidden.error';
import { assertCarOnboardingNotLocked } from '@/actions/car-onboarding/preparation';
import { readCarOnboarding } from '@/actions/car-onboarding/read';
import { saveCarOnboardingWithPreparationCheck } from '@/actions/car-onboarding/save-with-preparation';

export const confirmCarOnboardingInfoSession = async (id: string, caller: UserWithRole): Promise<void> => {
  if (!(await callerHasPermission(caller, Permission.ADMIN))) {
    throw new CarOnboardingForbiddenError();
  }

  const existing = await readCarOnboarding(id);
  assertCarOnboardingNotLocked(existing);

  if (existing.infoSessionStatus === CarOnboardingInfoSessionStatus.DONE) {
    return;
  }

  await saveCarOnboardingWithPreparationCheck({
    ...existing,
    infoSessionStatus: CarOnboardingInfoSessionStatus.DONE,
  });
};
