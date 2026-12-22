import { DEFAULT_STEP_RULES, type StepRules, computeStepState, getStepsForRecord } from './compute-step-state';
import type { CarOnboarding } from '@/domain/car-onboarding.model';
import type { StepDefinition } from './steps-config';
import { STEP_DEFINITIONS } from './steps-config';
import type { StepId } from './types';

export const getOrderedSteps = (onboarding: CarOnboarding): StepDefinition[] => {
  const visibleIds = new Set<string>(getStepsForRecord(onboarding));
  return STEP_DEFINITIONS.filter((s) => visibleIds.has(s.id));
};

export const getNextAccessibleStep = (
  onboarding: CarOnboarding,
  currentId: StepId,
  rules: StepRules = DEFAULT_STEP_RULES,
): StepDefinition | null => {
  const ordered = getOrderedSteps(onboarding);
  const index = ordered.findIndex((s) => s.id === currentId);
  if (index === -1) return null;

  for (let i = index + 1; i < ordered.length; i++) {
    const candidate = ordered[i];
    const state = computeStepState(candidate.id, onboarding, rules);
    if (state !== 'blocked') return candidate;
  }

  return null;
};
