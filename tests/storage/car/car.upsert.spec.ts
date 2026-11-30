import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/storage/utils', () => ({
  getPrismaClient: vi.fn(),
}));

import { dbCarUpsertByPcId } from '@/storage/car/car.upsert';
import { getPrismaClient } from '@/storage/utils';

describe('dbCarUpsertByPcId', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('upserts on the Play car id and returns the domain car', async () => {
    const now = new Date('2025-01-01T00:00:00Z');
    const mockPrisma = {
      car: {
        upsert: vi.fn().mockResolvedValue({
          id: '550e8400-e29b-41d4-a716-446655440010',
          pcId: 1793,
          name: 'Reno',
          ownerUserId: null,
          onboardingId: null,
          createdAt: now,
          updatedAt: now,
        }),
      },
    };
    vi.mocked(getPrismaClient).mockReturnValue(mockPrisma as never);

    const result = await dbCarUpsertByPcId({
      pcId: 1793,
      name: 'Reno',
      ownerUserId: null,
      onboardingId: null,
    });

    expect(mockPrisma.car.upsert).toHaveBeenCalledWith({
      where: { pcId: 1793 },
      create: { pcId: 1793, name: 'Reno', ownerUserId: null, onboardingId: null },
      update: { name: 'Reno', ownerUserId: null, onboardingId: null },
    });
    expect(result.pcId).toBe(1793);
    expect(result.name).toBe('Reno');
  });
});
