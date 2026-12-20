import { describe, expect, it } from 'vitest';
import { districtSchema } from '@/domain/district.model';
import { districtFilterSchema } from '@/domain/district.filter';

describe('district.model', () => {
  const valid = {
    id: '550e8400-e29b-41d4-a716-446655440000',
    pcId: 12,
    name: 'Gent - Binnenstad',
    description: 'Historic centre',
    email: 'binnenstad@degage.be',
    hub: { id: '550e8400-e29b-41d4-a716-446655440001', name: 'Gent' },
    antenna: { id: 'better-auth-user-id', name: 'Wim Vanschel' },
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  it('parses a valid district', () => {
    expect(districtSchema.safeParse(valid).success).toBe(true);
  });

  it('defaults optional fields to null', () => {
    const result = districtSchema.safeParse({ id: null, name: 'Mechelen' });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toMatchObject({ pcId: null, description: null, email: null, hub: null, antenna: null });
    }
  });

  it('fails when name is empty', () => {
    expect(districtSchema.safeParse({ ...valid, name: '   ' }).success).toBe(false);
  });

  it('fails when email is invalid', () => {
    expect(districtSchema.safeParse({ ...valid, email: 'not-an-email' }).success).toBe(false);
  });

  it('fails when pcId is not a positive integer', () => {
    expect(districtSchema.safeParse({ ...valid, pcId: 0 }).success).toBe(false);
    expect(districtSchema.safeParse({ ...valid, pcId: 1.5 }).success).toBe(false);
  });

  it('fails when hub id is not a uuid', () => {
    expect(districtSchema.safeParse({ ...valid, hub: { id: 'hub-1' } }).success).toBe(false);
  });

  it('rejects unknown properties', () => {
    expect(districtSchema.safeParse({ ...valid, hubId: valid.hub.id }).success).toBe(false);
  });
});

describe('district.filter', () => {
  it('defaults to sorting by name ascending', () => {
    const result = districtFilterSchema.parse({});
    expect(result.sortBy).toBe('name');
    expect(result.sortOrder).toBe('asc');
  });

  it('rejects unknown query params', () => {
    expect(districtFilterSchema.safeParse({ foo: 'bar' }).success).toBe(false);
  });

  it('rejects a hubId that is not a uuid', () => {
    expect(districtFilterSchema.safeParse({ hubId: 'gent' }).success).toBe(false);
  });
});
