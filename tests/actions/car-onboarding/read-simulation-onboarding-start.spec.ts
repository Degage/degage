import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/storage/car-onboarding/car-onboarding.find-by-simulation', () => ({
  dbCarOnboardingFindBySimulationId: vi.fn(),
}));

import { readSimulationOnboardingStart } from '@/actions/car-onboarding/read-simulation-onboarding-start';
import { dbCarOnboardingFindBySimulationId } from '@/storage/car-onboarding/car-onboarding.find-by-simulation';

describe('readSimulationOnboardingStart', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  const simulationId = '550e8400-e29b-41d4-a716-446655440010';

  it('is available when no onboarding points at the simulation', async () => {
    vi.mocked(dbCarOnboardingFindBySimulationId).mockResolvedValueOnce([]);

    await expect(readSimulationOnboardingStart(simulationId, 'caller')).resolves.toEqual({ state: 'available' });
  });

  it('returns the caller onboarding id when they own one', async () => {
    vi.mocked(dbCarOnboardingFindBySimulationId).mockResolvedValueOnce([
      { id: 'other-onboarding', ownerId: 'someone-else' },
      { id: 'own-onboarding', ownerId: 'caller' },
    ]);

    await expect(readSimulationOnboardingStart(simulationId, 'caller')).resolves.toEqual({
      state: 'owned',
      onboardingId: 'own-onboarding',
    });
  });

  it('is taken for a guest or another person without revealing an onboarding id', async () => {
    vi.mocked(dbCarOnboardingFindBySimulationId).mockResolvedValue([{ id: 'hidden-onboarding', ownerId: 'someone-else' }]);

    await expect(readSimulationOnboardingStart(simulationId, null)).resolves.toEqual({ state: 'taken' });
    await expect(readSimulationOnboardingStart(simulationId, 'caller')).resolves.toEqual({ state: 'taken' });
  });
});
