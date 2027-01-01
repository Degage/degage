import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/storage/insurance-price-benchmark/insurance-price-benchmark.read', () => ({
  dbInsurancePriceBenchmarkFindMostRecent: vi.fn(),
}));
vi.mock('@/actions/simulation/simulation-utils', () => ({
  addInfoMessage: vi.fn(),
  getSimulationMessage: vi.fn(),
}));

import { calculateCarInsurance } from '@/actions/simulation/car-insurance-calculator';
import { getSimulationMessage } from '@/actions/simulation/simulation-utils';
import { type SimulationResultBuilder, SimulationStepCode } from '@/domain/simulation.model';
import { dbInsurancePriceBenchmarkFindMostRecent } from '@/storage/insurance-price-benchmark/insurance-price-benchmark.read';

describe('calculateCarInsurance', () => {
  const result = {} as SimulationResultBuilder;
  const pointInTime = new Date(2027, 0, 1);

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('reports the year of the benchmark it used', async () => {
    vi.mocked(dbInsurancePriceBenchmarkFindMostRecent).mockResolvedValueOnce({
      id: '550e8400-e29b-41d4-a716-446655440000',
      year: 2026,
      maxCarPrice: 999_999_999,
      baseRate: 400,
      rate: 0.04,
      createdAt: null,
      updatedAt: null,
    });

    expect(await calculateCarInsurance(result, 10_000, pointInTime)).toBe(800);
    expect(dbInsurancePriceBenchmarkFindMostRecent).toHaveBeenCalledWith(2027, 10_000);
    expect(getSimulationMessage).toHaveBeenCalledWith(
      SimulationStepCode.CAR_INSURANCE_ESTIMATED,
      expect.objectContaining({ year: 2026 }),
    );
  });

  it('throws when no benchmark applies', async () => {
    vi.mocked(dbInsurancePriceBenchmarkFindMostRecent).mockResolvedValueOnce(null);

    await expect(calculateCarInsurance(result, 10_000, pointInTime)).rejects.toThrow('No insurance price benchmark found');
  });
});
