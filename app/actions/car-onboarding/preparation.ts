import {
  CarOnboarding,
  CarOnboardingCarValueStatus,
  CarOnboardingInPreparationStatus,
  CarOnboardingInfoSessionStatus,
  CarOnboardingRoadAssistancePlanStatus,
  canUpdateInsurer,
  isCarInfoSectionComplete,
  isCarStickerSectionComplete,
  isCarValueProposedToOwner,
  isInfoSessionSectionComplete,
  isInsurerSectionComplete,
  isPlayConnectorSectionComplete,
  isPreparationConfirmed,
  isRoadAssistancePlanSectionComplete,
  isShareStartSectionComplete,
  isUserInfoSectionComplete,
} from '@/domain/car-onboarding.model';
import { CarOnboardingConfirmedError } from '@/actions/car-onboarding/car-onboarding-confirmed.error';
import { CarOnboardingForbiddenError } from '@/actions/car-onboarding/car-onboarding-forbidden.error';
import { CarOnboardingInvalidCarValueStatusError } from '@/actions/car-onboarding/car-onboarding-invalid-car-value-status.error';
import { CarOnboardingInvalidInfoSessionStatusError } from '@/actions/car-onboarding/car-onboarding-invalid-info-session-status.error';
import { CarOnboardingInvalidInsurerStatusError } from '@/actions/car-onboarding/car-onboarding-invalid-insurer-status.error';
import { CarOnboardingInvalidRoadAssistancePlanStatusError } from '@/actions/car-onboarding/car-onboarding-invalid-road-assistance-plan-status.error';
import { CarOnboardingLockedError } from '@/actions/car-onboarding/car-onboarding-locked.error';
import { CarOnboardingPreparationNotReadyError } from '@/actions/car-onboarding/car-onboarding-preparation-not-ready.error';
import { callerHasPermission } from '@/actions/user/caller-has-permission';
import { Permission } from '@/domain/permission.model';
import type { UserWithRole } from '@/domain/better-auth-role.model';

export const isCarValueSectionComplete = (onboarding: CarOnboarding): boolean => {
  return onboarding.carValueStatus === CarOnboardingCarValueStatus.RESOLVED;
};

export const isPreparationReady = (onboarding: CarOnboarding): boolean => {
  return (
    isPlayConnectorSectionComplete(onboarding) &&
    isInfoSessionSectionComplete(onboarding) &&
    isCarInfoSectionComplete(onboarding) &&
    isUserInfoSectionComplete(onboarding) &&
    isCarValueSectionComplete(onboarding) &&
    isInsurerSectionComplete(onboarding) &&
    isShareStartSectionComplete(onboarding) &&
    isRoadAssistancePlanSectionComplete(onboarding) &&
    isCarStickerSectionComplete(onboarding) &&
    isPreparationConfirmed(onboarding)
  );
};

export const assertCarOnboardingNotLocked = (onboarding: CarOnboarding): void => {
  if (onboarding.statusInPreparation === CarOnboardingInPreparationStatus.LOCKED) {
    throw new CarOnboardingLockedError();
  }
};

export const assertCarOnboardingNotConfirmedForOwner = async (onboarding: CarOnboarding, user: UserWithRole): Promise<void> => {
  if (await callerHasPermission(user, Permission.ADMIN)) return;
  if (isPreparationConfirmed(onboarding)) {
    throw new CarOnboardingConfirmedError();
  }
};

export const assertCarOnboardingPreparationReady = (onboarding: CarOnboarding): void => {
  if (onboarding.statusInPreparation !== CarOnboardingInPreparationStatus.READY || !isPreparationReady(onboarding)) {
    throw new CarOnboardingPreparationNotReadyError();
  }
};

export const assertCarOnboardingPartialUpdateAllowed = async (onboarding: CarOnboarding, user: UserWithRole): Promise<void> => {
  if (await callerHasPermission(user, Permission.ADMIN)) return;
  if (onboarding.owner?.id === user.id) return;
  throw new CarOnboardingForbiddenError();
};

export const assertCarValueStatusIsProposal = (onboarding: CarOnboarding): void => {
  if (!isCarValueProposedToOwner(onboarding)) {
    throw new CarOnboardingInvalidCarValueStatusError();
  }
};

export const assertInsurerStatusIsTodo = (onboarding: CarOnboarding): void => {
  if (!canUpdateInsurer(onboarding)) {
    throw new CarOnboardingInvalidInsurerStatusError();
  }
};

export const assertRoadAssistancePlanStatusIsTodo = (onboarding: CarOnboarding): void => {
  if (onboarding.roadAssistancePlanStatus !== CarOnboardingRoadAssistancePlanStatus.TODO) {
    throw new CarOnboardingInvalidRoadAssistancePlanStatusError();
  }
};

export const assertInfoSessionStatusIsTodo = (onboarding: CarOnboarding): void => {
  if (onboarding.infoSessionStatus !== CarOnboardingInfoSessionStatus.TODO) {
    throw new CarOnboardingInvalidInfoSessionStatusError();
  }
};

export const assertInfoSessionStatusIsEnrolled = (onboarding: CarOnboarding): void => {
  if (onboarding.infoSessionStatus !== CarOnboardingInfoSessionStatus.ENROLLED) {
    throw new CarOnboardingInvalidInfoSessionStatusError();
  }
};

export const applyCarValueProposalTransition = (existing: CarOnboarding, updated: CarOnboarding): CarOnboarding => {
  const carValueChanged = updated.carValue !== existing.carValue;
  const statusAllowsTransition =
    existing.carValueStatus === CarOnboardingCarValueStatus.TODO || existing.carValueStatus === CarOnboardingCarValueStatus.COUNTER;

  const canTransition =
    statusAllowsTransition && (carValueChanged || (existing.carValueStatus === CarOnboardingCarValueStatus.TODO && updated.carValue > 0));

  if (!canTransition) {
    return updated;
  }

  return {
    ...updated,
    carValueStatus: CarOnboardingCarValueStatus.PROPOSAL,
  };
};

export const applyPreparationStatus = (onboarding: CarOnboarding): CarOnboarding => {
  if (onboarding.statusInPreparation === CarOnboardingInPreparationStatus.LOCKED) {
    return onboarding;
  }

  return {
    ...onboarding,
    statusInPreparation: isPreparationReady(onboarding) ? CarOnboardingInPreparationStatus.READY : CarOnboardingInPreparationStatus.OPEN,
  };
};
