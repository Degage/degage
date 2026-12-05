import { callerHasPermission } from '@/actions/user/caller-has-permission';
import { Permission } from '@/domain/permission.model';
import {
  CarOnboarding,
  type CarOnboardingCreateInput,
  applyInsurerStatus,
  applyRoadAssistancePlanStatus,
  carOnboardingCreateInputSchema,
  carOnboardingFromSimulation,
  carOnboardingSchema,
  hasInsuranceContractFromIsPurchased,
} from '@/domain/car-onboarding.model';
import type { UserWithRole } from '@/domain/better-auth-role.model';
import { readSimulation } from '@/actions/simulation/read';
import { dbCarOnboardingCreate } from '@/storage/car-onboarding/car-onboarding.create';
import { CarOnboardingForbiddenError } from '@/actions/car-onboarding/car-onboarding-forbidden.error';
import { notifyCarOnboardingCreated } from '@/actions/car-onboarding/notify-notification-emails';
import { readCarOnboarding } from '@/actions/car-onboarding/read';

export const createCarOnboarding = async (input: CarOnboardingCreateInput, caller: UserWithRole): Promise<CarOnboarding> => {
  const validatedInput = carOnboardingCreateInputSchema.parse(input);

  const draft =
    validatedInput.simulation != null
      ? carOnboardingFromSimulation(await readSimulation(validatedInput.simulation.id), { ownerId: caller.id })
      : await (async () => {
          if (!(await callerHasPermission(caller, Permission.ADMIN))) {
            throw new CarOnboardingForbiddenError();
          }
          return carOnboardingSchema.parse({ id: null, createdAt: null, updatedAt: null });
        })();

  const withCarTypeFlags =
    validatedInput.simulation == null && (validatedInput.isPurchased !== undefined || validatedInput.isNewCar !== undefined)
      ? {
          ...draft,
          isPurchased: validatedInput.isPurchased ?? false,
          isNewCar: validatedInput.isPurchased === true ? (validatedInput.isNewCar ?? false) : false,
        }
      : draft;

  const toCreate = carOnboardingSchema.parse({
    ...withCarTypeFlags,
    hasInsuranceContract: hasInsuranceContractFromIsPurchased(withCarTypeFlags.isPurchased),
    id: null,
    createdAt: null,
    updatedAt: null,
  });

  const withInsurer = applyInsurerStatus(toCreate);
  const withRoadAssistancePlan = applyRoadAssistancePlanStatus(withInsurer);
  const created = await dbCarOnboardingCreate(withRoadAssistancePlan);
  const createdOnboarding = await readCarOnboarding(created.id!);
  await notifyCarOnboardingCreated(createdOnboarding);
  return createdOnboarding;
};
