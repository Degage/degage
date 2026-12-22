import {
  CarOnboarding,
  CarOnboardingCarValueStatus,
  CarOnboardingInPreparationStatus,
  CarOnboardingInfoSessionStatus,
  isCarInfoSectionComplete,
  isCarStickerSectionComplete,
  isCarValueProposedToOwner,
  isInfoSessionEnrolled,
  isInfoSessionSectionComplete,
  isInsurerSectionComplete,
  isPlayConnectorSectionComplete,
  isPreparationConfirmed,
  isRoadAssistancePlanSectionComplete,
  isShareStartSectionComplete,
  isUserInfoSectionComplete,
} from '@/domain/car-onboarding.model';
import type { PrepStepId, StepId, StepState } from './types';
import { computeContractStepState } from './compute-contract-step-state';

// Settings outside the onboarding record that change which steps are open.
export type StepRules = {
  // With native infosessions the owner books in this app, so the info session step does not need a Degapp link.
  nativeInfosessions: boolean;
};

export const DEFAULT_STEP_RULES: StepRules = { nativeInfosessions: false };

export const getStepsForRecord = (_onboarding: CarOnboarding): PrepStepId[] => {
  return [
    'play-connector',
    'info-session',
    'user-info',
    'car-info',
    'insurer',
    'road-assistance-plan',
    'car-value',
    'share-start',
    'car-stickers',
  ];
};

const hasInfoSessionPrerequisites = (onboarding: CarOnboarding): boolean => {
  return isPlayConnectorSectionComplete(onboarding) && isInfoSessionEnrolled(onboarding);
};

export const arePrerequisitesMet = (stepId: PrepStepId, onboarding: CarOnboarding, rules: StepRules = DEFAULT_STEP_RULES): boolean => {
  if (stepId === 'play-connector' || stepId === 'user-info' || stepId === 'car-info' || stepId === 'insurer') return true;
  if (stepId === 'info-session') return rules.nativeInfosessions || isPlayConnectorSectionComplete(onboarding);
  if (stepId === 'share-start') {
    return hasInfoSessionPrerequisites(onboarding) && isInsurerSectionComplete(onboarding);
  }
  if (stepId === 'road-assistance-plan' || stepId === 'car-value' || stepId === 'car-stickers') {
    return hasInfoSessionPrerequisites(onboarding);
  }
  return false;
};

export const isStepComplete = (stepId: StepId, onboarding: CarOnboarding): boolean => {
  switch (stepId) {
    case 'play-connector':
      return isPlayConnectorSectionComplete(onboarding);
    case 'info-session':
      return isInfoSessionSectionComplete(onboarding);
    case 'user-info':
      return isUserInfoSectionComplete(onboarding);
    case 'car-info':
      return isCarInfoSectionComplete(onboarding);
    case 'insurer':
      return isInsurerSectionComplete(onboarding);
    case 'share-start':
      return isShareStartSectionComplete(onboarding);
    case 'road-assistance-plan':
      return isRoadAssistancePlanSectionComplete(onboarding);
    case 'car-value':
      return onboarding.isPurchased || onboarding.carValueStatus === CarOnboardingCarValueStatus.RESOLVED;
    case 'car-stickers':
      return isCarStickerSectionComplete(onboarding);
    case 'contract':
      return computeContractStepState(onboarding) === 'done';
    default:
      return false;
  }
};

export const computeStepState = (stepId: StepId, onboarding: CarOnboarding, rules: StepRules = DEFAULT_STEP_RULES): StepState => {
  if (stepId === 'contract') {
    return computeContractStepState(onboarding);
  }

  if (isStepComplete(stepId, onboarding)) return 'done';
  if (!arePrerequisitesMet(stepId, onboarding, rules)) return 'blocked';

  if (stepId === 'info-session') {
    if (onboarding.infoSessionStatus === CarOnboardingInfoSessionStatus.ENROLLED) return 'pending';
    return 'todo';
  }

  if (stepId === 'car-value') {
    switch (onboarding.carValueStatus) {
      case CarOnboardingCarValueStatus.TODO:
        return isCarValueProposedToOwner(onboarding) ? 'todo' : 'pending';
      case CarOnboardingCarValueStatus.PROPOSAL:
        return 'todo';
      case CarOnboardingCarValueStatus.COUNTER:
        return 'pending';
      case CarOnboardingCarValueStatus.RESOLVED:
        return 'done';
    }
  }

  return 'todo';
};

export const isStepReadOnly = (stepId: StepId, onboarding: CarOnboarding): boolean => {
  if (stepId === 'contract') return true;
  if (onboarding.statusInPreparation === CarOnboardingInPreparationStatus.LOCKED) return true;
  if (isPreparationConfirmed(onboarding)) return true;

  if (stepId === 'play-connector' && isPlayConnectorSectionComplete(onboarding)) {
    return true;
  }

  if (stepId === 'info-session' && isInfoSessionSectionComplete(onboarding)) {
    return true;
  }

  if (stepId === 'car-value') {
    if (onboarding.isPurchased) return true;
    if (onboarding.carValueStatus === CarOnboardingCarValueStatus.COUNTER) return true;
    if (onboarding.carValueStatus === CarOnboardingCarValueStatus.RESOLVED) return true;
    if (onboarding.carValueStatus === CarOnboardingCarValueStatus.TODO && !isCarValueProposedToOwner(onboarding)) {
      return true;
    }
    return false;
  }

  return false;
};
