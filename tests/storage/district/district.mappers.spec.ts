import { describe, expect, it } from 'vitest';
import { dbDistrictToDomain, districtToDbCreate, districtToDbUpdate } from '@/storage/district/district.mappers';
import { district } from '../../builders/district.builder';

const hubId = '550e8400-e29b-41d4-a716-446655440001';

describe('district.mappers', () => {
  it('maps relations to id/name objects', () => {
    const now = new Date();
    const result = dbDistrictToDomain({
      id: 'd-1',
      pcId: 7,
      name: 'Gent - Ledeberg',
      description: null,
      email: 'ledeberg@degage.be',
      hubId,
      hub: { id: hubId, name: 'Gent' },
      antennaId: 'user-1',
      antenna: { id: 'user-1', name: 'John Wante' },
      createdAt: now,
      updatedAt: now,
    });

    expect(result).toEqual({
      id: 'd-1',
      pcId: 7,
      name: 'Gent - Ledeberg',
      description: null,
      email: 'ledeberg@degage.be',
      hub: { id: hubId, name: 'Gent' },
      antenna: { id: 'user-1', name: 'John Wante' },
      createdAt: now,
      updatedAt: now,
    });
  });

  it('maps missing relations to null', () => {
    const now = new Date();
    const result = dbDistrictToDomain({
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
    });

    expect(result.hub).toBeNull();
    expect(result.antenna).toBeNull();
  });

  it('connects relations on create and leaves them out when empty', () => {
    expect(districtToDbCreate(district({ hub: { id: hubId }, antenna: { id: 'user-1' } }))).toMatchObject({
      hub: { connect: { id: hubId } },
      antenna: { connect: { id: 'user-1' } },
    });

    const empty = districtToDbCreate(district({}));
    expect(empty.hub).toBeUndefined();
    expect(empty.antenna).toBeUndefined();
  });

  it('disconnects relations on update when they are cleared', () => {
    const result = districtToDbUpdate(district({}));
    expect(result.hub).toEqual({ disconnect: true });
    expect(result.antenna).toEqual({ disconnect: true });
  });
});
