import type { OwnedCar } from '@/actions/car/owned-cars';

export async function loadOwnedCars(signal: AbortSignal, monday?: string): Promise<OwnedCar[]> {
  const query = monday ? `?week=${encodeURIComponent(monday)}` : '';
  const response = await fetch(`/api/car-sharing/my-cars${query}`, { signal, cache: 'no-store' });
  if (!response.ok) throw new Error('Unable to load owned cars');
  const data = (await response.json()) as { cars: OwnedCar[] };
  if (!Array.isArray(data.cars)) throw new Error('Unexpected owned cars response');
  return data.cars;
}
