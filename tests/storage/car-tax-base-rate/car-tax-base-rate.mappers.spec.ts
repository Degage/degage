import { describe, expect, it } from 'vitest';

import { dbCarTaxBaseRateToDomain } from '@/storage/car-tax-base-rate/car-tax-base-rate.mappers';
import { inTimeZone } from '../../setup/time-zone';

const row = {
  id: '550e8400-e29b-41d4-a716-446655440000',
  fiscalRegion: { id: '550e8400-e29b-41d4-a716-446655440001', code: 'flanders', translations: [] },
  maxCc: 1498,
  fiscalPk: 8,
  start: new Date('2025-07-01T00:00:00.000Z'),
  end: new Date('2026-06-30T00:00:00.000Z'),
  rate: 300,
  createdAt: new Date(),
  updatedAt: new Date(),
};

type Row = Parameters<typeof dbCarTaxBaseRateToDomain>[0];

describe('dbCarTaxBaseRateToDomain', () => {
  it.each(['UTC', 'Europe/Brussels', 'America/New_York'])('reads the period as days in %s', async (timeZone) => {
    const rate = await inTimeZone(timeZone, () => dbCarTaxBaseRateToDomain(row as unknown as Row, 'nl'));

    expect(rate).toMatchObject({ start: '2025-07-01', end: '2026-06-30' });
  });

  it('keeps an open period open', () => {
    const rate = dbCarTaxBaseRateToDomain({ ...row, start: null, end: null } as unknown as Row, 'nl');

    expect(rate).toMatchObject({ start: null, end: null });
  });
});
