import type { RideTariff } from './ride-kilometers.model';

export function estimateRideCost(kilometers: number, tariff: RideTariff) {
  const [first, second, remaining] = tariff;
  return Math.min(kilometers, 100) * first + Math.min(Math.max(kilometers - 100, 0), 100) * second + Math.max(kilometers - 200, 0) * remaining;
}
