import { callerHasPermission } from '@/actions/user/caller-has-permission';
import { Permission } from '@/domain/permission.model';
import { CarOnboardingContractMissingError } from '@/actions/car-onboarding/car-onboarding-contract.error';
import { CarOnboardingForbiddenError } from '@/actions/car-onboarding/car-onboarding-forbidden.error';
import { readCarOnboarding } from '@/actions/car-onboarding/read';
import { resendContract } from '@/actions/contract/resend';
import type { Contract } from '@/domain/contract.model';
import type { UserWithRole } from '@/domain/better-auth-role.model';

export const resendCarOnboardingContract = async (id: string, caller: UserWithRole): Promise<Contract> => {
  if (!(await callerHasPermission(caller, Permission.ADMIN))) {
    throw new CarOnboardingForbiddenError();
  }

  const onboarding = await readCarOnboarding(id);
  if (onboarding.contract?.id == null) {
    throw new CarOnboardingContractMissingError();
  }

  return resendContract(onboarding.contract.id);
};
