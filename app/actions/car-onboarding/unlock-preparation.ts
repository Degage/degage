import { callerHasPermission } from '@/actions/user/caller-has-permission';
import { CarOnboardingInPreparationStatus } from '@/domain/car-onboarding.model';
import { Permission } from '@/domain/permission.model';
import type { UserWithRole } from '@/domain/better-auth-role.model';
import { CarOnboardingForbiddenError } from '@/actions/car-onboarding/car-onboarding-forbidden.error';
import { readCarOnboarding } from '@/actions/car-onboarding/read';
import { saveCarOnboardingWithPreparationCheck } from '@/actions/car-onboarding/save-with-preparation';

export const unlockCarOnboardingPreparation = async (id: string, caller: UserWithRole): Promise<void> => {
  if (!(await callerHasPermission(caller, Permission.ADMIN))) {
    throw new CarOnboardingForbiddenError();
  }

  const existing = await readCarOnboarding(id);

  if (existing.statusInPreparation !== CarOnboardingInPreparationStatus.LOCKED) {
    return;
  }

  await saveCarOnboardingWithPreparationCheck({
    ...existing,
    statusInPreparation: CarOnboardingInPreparationStatus.OPEN,
  });
};
