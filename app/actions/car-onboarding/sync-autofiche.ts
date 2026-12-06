import { callerHasPermission } from '@/actions/user/caller-has-permission';
import { Permission } from '@/domain/permission.model';
import { isPlayConnectorSectionComplete } from '@/domain/car-onboarding.model';
import type { UserWithRole } from '@/domain/better-auth-role.model';
import { CarOnboardingAdminModeUnavailableError } from '@/actions/car-onboarding/car-onboarding-admin-mode-unavailable.error';
import { CarOnboardingForbiddenError } from '@/actions/car-onboarding/car-onboarding-forbidden.error';
import { CarOnboardingPlayConnectorMissingError } from '@/actions/car-onboarding/car-onboarding-play-connector-missing.error';
import { mapCarOnboardingToPlayCar } from '@/actions/car-onboarding/map-to-play-car';
import { readCarOnboarding } from '@/actions/car-onboarding/read';
import { createPlayCar } from '@/actions/play-connector/create-car';
import { updatePlayCar } from '@/actions/play-connector/update-car';
import { logger } from '@/lib/logger';
import { toPlayCarCreateInput } from '@/play-connector/cars.model';
import { dbCarOnboardingUpdate } from '@/storage/car-onboarding/car-onboarding.update';
import { dbUserReadOldestAdmin } from '@/storage/user/user.read-oldest-admin';

export const syncCarOnboardingAutofiche = async (id: string, caller: UserWithRole) => {
  if (!(await callerHasPermission(caller, Permission.ADMIN))) {
    throw new CarOnboardingForbiddenError();
  }

  const existing = await readCarOnboarding(id);
  if (existing.owner?.id == null || !isPlayConnectorSectionComplete(existing)) {
    throw new CarOnboardingPlayConnectorMissingError();
  }

  const mapped = await mapCarOnboardingToPlayCar(existing);
  let carPcId = existing.carPcId;

  if (carPcId == null) {
    const created = await createPlayCar(existing.owner.id, toPlayCarCreateInput(mapped));
    carPcId = created.id;
    await dbCarOnboardingUpdate({ ...existing, carPcId });
  }

  // TODO: replace oldest-admin lookup with a dedicated admin-mode play connector account.
  const admin = await dbUserReadOldestAdmin();
  if (!admin) {
    logger.error('[car-onboarding] no admin user for autofiche sync');
    throw new CarOnboardingAdminModeUnavailableError('No admin user available for autofiche sync');
  }

  try {
    await updatePlayCar(admin.id, carPcId, mapped);
  } catch (error) {
    // Play applies the form update, then responds in a way the client treats as a failure.
    logger.exception(error, { operation: 'syncCarOnboardingAutofiche.update', adminUserId: admin.id, carPcId });
  }

  return readCarOnboarding(id);
};
