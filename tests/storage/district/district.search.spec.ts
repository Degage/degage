import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/storage/utils', () => ({
  getPrismaClient: vi.fn(),
}));

import { dbDistrictSearch, filterToQuery } from '@/storage/district/district.search';
import { districtFilterSchema } from '@/domain/district.filter';
import { getPrismaClient } from '@/storage/utils';

const hubId = '550e8400-e29b-41d4-a716-446655440001';

describe('district.search', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('builds no conditions for an empty filter', () => {
    expect(filterToQuery(districtFilterSchema.parse({}))).toEqual({ hubId: undefined, antennaId: undefined });
  });

  it('searches name, email and antenna name for a query', () => {
    const where = filterToQuery(districtFilterSchema.parse({ query: ' gent ', hubId }));
    expect(where.hubId).toBe(hubId);
    expect(where.OR).toEqual([
      { name: { contains: 'gent', mode: 'insensitive' } },
      { email: { contains: 'gent', mode: 'insensitive' } },
      { antenna: { is: { name: { contains: 'gent', mode: 'insensitive' } } } },
    ]);
  });

  it('returns a page with mapped records', async () => {
    const now = new Date();
    const mockPrisma = {
      district: {
        count: vi.fn().mockResolvedValue(1),
        findMany: vi.fn().mockResolvedValue([
          {
            id: 'd-1',
            pcId: null,
            name: 'Mechelen',
            description: null,
            email: null,
            hubId: null,
            hub: null,
            antennaId: null,
            antenna: null,
            createdAt: now,
            updatedAt: now,
          },
        ]),
      },
    };
    vi.mocked(getPrismaClient).mockReturnValue(mockPrisma as any);

    const result = await dbDistrictSearch(districtFilterSchema.parse({ skip: 20, take: 10, sortBy: 'pcId', sortOrder: 'desc' }));

    expect(result.total).toBe(1);
    expect(result.records[0]).toMatchObject({ id: 'd-1', name: 'Mechelen', hub: null, antenna: null });
    expect(mockPrisma.district.findMany).toHaveBeenCalledWith(expect.objectContaining({ skip: 20, take: 10, orderBy: { pcId: 'desc' } }));
  });
});
