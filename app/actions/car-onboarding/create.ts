import { callerHasPermission } from '@/actions/user/caller-has-permission';
import { isFeatureFlagEnabled } from '@/actions/feature-flag/read';
import { Permission } from '@/domain/permission.model';
import { CAR_ONBOARDING_FEATURE_FLAG } from '@/domain/feature-flag.model';
import { isQualifyingSimulationResult } from '@/domain/simulation.model';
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
import { dbCarOnboardingFindBySimulationId } from '@/storage/car-onboarding/car-onboarding.find-by-simulation';
import { CarOnboardingForbiddenError } from '@/actions/car-onboarding/car-onboarding-forbidden.error';
import { CarOnboardingSimulationTakenError } from '@/actions/car-onboarding/car-onboarding-simulation-taken.error';
import { notifyCarOnboardingCreated } from '@/actions/car-onboarding/notify-notification-emails';
import { readCarOnboarding } from '@/actions/car-onboarding/read';
import { isNativeInfosessionsEnabled } from '@/actions/infosession/actor';
import { syncCarOnboardingFromAttendanceHistory } from '@/actions/infosession/car-onboarding-sync';

const draftFromSimulation = async (simulationId: string, caller: UserWithRole) => {
  const isAdmin = await callerHasPermission(caller, Permission.ADMIN);
  if (!isAdmin && !(await isFeatureFlagEnabled(CAR_ONBOARDING_FEATURE_FLAG))) {
    throw new CarOnboardingForbiddenError();
  }

  const simulation = await readSimulation(simulationId);
  if (!isAdmin) {
    if (!isQualifyingSimulationResult(simulation.resultCode)) {
      throw new CarOnboardingForbiddenError();
    }
    const existing = await dbCarOnboardingFindBySimulationId(simulationId);
    if (existing.length > 0) {
      throw new CarOnboardingSimulationTakenError();
    }
  }

  return carOnboardingFromSimulation(simulation, { ownerId: caller.id });
};

const emptyDraftForAdmin = async (caller: UserWithRole) => {
  if (!(await callerHasPermission(caller, Permission.ADMIN))) {
    throw new CarOnboardingForbiddenError();
  }
  return carOnboardingSchema.parse({ id: null, createdAt: null, updatedAt: null });
};

export const createCarOnboarding = async (input: CarOnboardingCreateInput, caller: UserWithRole): Promise<CarOnboarding> => {
  const validatedInput = carOnboardingCreateInputSchema.parse(input);
  const draft = validatedInput.simulation ? await draftFromSimulation(validatedInput.simulation.id, caller) : await emptyDraftForAdmin(caller);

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
  const ownerId = created.owner?.id ?? withRoadAssistancePlan.owner?.id;
  if (ownerId && (await isNativeInfosessionsEnabled())) {
    await syncCarOnboardingFromAttendanceHistory(created.id!, ownerId);
  }
  const createdOnboarding = await readCarOnboarding(created.id!);
  await notifyCarOnboardingCreated(createdOnboarding);
  return createdOnboarding;
};
