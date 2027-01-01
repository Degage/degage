import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/storage/utils', () => ({ getPrismaClient: vi.fn() }));
vi.mock('@/storage/insurance-price-benchmark/insurance-price-benchmark.mappers', () => ({
  dbInsurancePriceBenchmarkToDomain: vi.fn((row: unknown) => row),
}));

import { dbInsurancePriceBenchmarkFindMostRecent } from '@/storage/insurance-price-benchmark/insurance-price-benchmark.read';
import { getPrismaClient } from '@/storage/utils';

describe('dbInsurancePriceBenchmarkFindMostRecent', () => {
  const findFirst = vi.fn();

  beforeEach(() => {
    vi.mocked(getPrismaClient).mockReturnValue({
      insurancePriceBenchmark: { findFirst },
    } as unknown as ReturnType<typeof getPrismaClient>);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('accepts earlier years and prefers the latest one', async () => {
    const row = { id: 'benchmark-2026', year: 2026 };
    findFirst.mockResolvedValueOnce(row);

    const result = await dbInsurancePriceBenchmarkFindMostRecent(2027, 15_000);

    expect(result).toEqual(row);
    expect(findFirst).toHaveBeenCalledWith({
      where: { year: { lte: 2027 }, maxCarPrice: { gt: 15_000 } },
      orderBy: [{ year: 'desc' }, { updatedAt: 'desc' }],
    });
  });

  it('returns null when no benchmark applies', async () => {
    findFirst.mockResolvedValueOnce(null);

    expect(await dbInsurancePriceBenchmarkFindMostRecent(2027, 15_000)).toBeNull();
  });
});
