import { describe, expect, it } from 'vitest';

import { dbCarTaxFlatRateToDomain } from '@/storage/car-tax-flat-rate/car-tax-flat-rate.mappers';
import { inTimeZone } from '../../setup/time-zone';

const row = {
  id: '550e8400-e29b-41d4-a716-446655440000',
  fiscalRegion: { id: '550e8400-e29b-41d4-a716-446655440001', code: 'flanders', translations: [] },
  start: new Date('2026-01-01T00:00:00.000Z'),
  rate: 100,
  createdAt: new Date(),
  updatedAt: new Date(),
};

type Row = Parameters<typeof dbCarTaxFlatRateToDomain>[0];

describe('dbCarTaxFlatRateToDomain', () => {
  it.each(['UTC', 'Europe/Brussels', 'America/New_York'])('reads the start as a day in %s', async (timeZone) => {
    const rate = await inTimeZone(timeZone, () => dbCarTaxFlatRateToDomain(row as unknown as Row, 'nl'));

    expect(rate.start).toBe('2026-01-01');
  });

  it('keeps a missing start empty', () => {
    expect(dbCarTaxFlatRateToDomain({ ...row, start: null } as unknown as Row, 'nl').start).toBeNull();
  });
});
