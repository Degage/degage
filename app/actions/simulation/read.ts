import type { Simulation } from '@/domain/simulation.model';
import { isFeatureFlagEnabled } from '@/actions/feature-flag/read';
import { type SimulationOnboardingStart, readSimulationOnboardingStart } from '@/actions/car-onboarding/read-simulation-onboarding-start';
import { CAR_ONBOARDING_FEATURE_FLAG } from '@/domain/feature-flag.model';
import { dbSimulationReadPublic, dbSimulationReadWithRelations } from '@/storage/simulation/simulation.read';

export type PublicSimulation = Omit<Simulation, 'email'> & {
  email: string | null;
  townHasActiveMembers: boolean;
  townMunicipality: string;
  carOnboardingStart?: SimulationOnboardingStart;
};

export const readSimulation = async (id: string) => {
  return dbSimulationReadWithRelations(id);
};

export const readPublicSimulation = async (
  id: string,
  options?: { includeEmail?: boolean; callerId?: string | null },
): Promise<PublicSimulation> => {
  const simulation = await dbSimulationReadPublic(id, options);
  if (!(await isFeatureFlagEnabled(CAR_ONBOARDING_FEATURE_FLAG))) {
    return simulation;
  }

  return {
    ...simulation,
    carOnboardingStart: await readSimulationOnboardingStart(id, options?.callerId ?? null),
  };
};
