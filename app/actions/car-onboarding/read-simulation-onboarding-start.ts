import { dbCarOnboardingFindBySimulationId } from '@/storage/car-onboarding/car-onboarding.find-by-simulation';

export type SimulationOnboardingStart = { state: 'available' } | { state: 'owned'; onboardingId: string } | { state: 'taken' };

export const readSimulationOnboardingStart = async (simulationId: string, callerId: string | null): Promise<SimulationOnboardingStart> => {
  const existing = await dbCarOnboardingFindBySimulationId(simulationId);
  if (existing.length === 0) {
    return { state: 'available' };
  }

  const owned = callerId != null ? existing.find((onboarding) => onboarding.ownerId === callerId) : undefined;
  if (owned) {
    return { state: 'owned', onboardingId: owned.id };
  }

  return { state: 'taken' };
};
