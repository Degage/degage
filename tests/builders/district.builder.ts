import { District } from '@/domain/district.model';

export const district = (data: Partial<District> = {}): District => {
  return {
    id: data.id === undefined ? '550e8400-e29b-41d4-a716-446655440000' : data.id,
    pcId: data.pcId ?? null,
    name: data.name || 'Gent - Binnenstad',
    description: data.description ?? null,
    email: data.email ?? null,
    hub: data.hub ?? null,
    antenna: data.antenna ?? null,
    createdAt: data.createdAt || new Date(),
    updatedAt: data.updatedAt || new Date(),
  };
};
