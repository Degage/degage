import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/storage/car-onboarding/car-onboarding.search', () => ({
  dbCarOnboardingSearch: vi.fn(),
}));

import { listMyCarOnboardings } from '@/actions/car-onboarding/list-mine';
import { dbCarOnboardingSearch } from '@/storage/car-onboarding/car-onboarding.search';
import { carOnboarding } from '../../builders/car-onboarding.builder';

describe('listMyCarOnboardings', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('searches only the caller’s onboardings, most recently updated first', async () => {
    const row = carOnboarding({ owner: { id: 'user-1' } });
    vi.mocked(dbCarOnboardingSearch).mockResolvedValueOnce({ records: [row], total: 1 });

    const result = await listMyCarOnboardings({ id: 'user-1' });

    expect(result).toEqual([row]);
    expect(dbCarOnboardingSearch).toHaveBeenCalledWith(
      expect.objectContaining({ ownerIds: ['user-1'], sortBy: 'updatedAt', sortOrder: 'desc' }),
    );
  });
});
