import { describe, expect, it } from 'vitest';

import { infosessionDateToLocalInput, infosessionLocalInputToDate } from '@/domain/infosession-time';

describe('infosession time zone', () => {
  it('reads the datetime-local value as Brussels time in winter and summer', () => {
    expect(infosessionLocalInputToDate('2027-01-12T20:00')?.toISOString()).toBe('2027-01-12T19:00:00.000Z');
    expect(infosessionLocalInputToDate('2027-07-12T20:00')?.toISOString()).toBe('2027-07-12T18:00:00.000Z');
  });

  it('round-trips to the datetime-local value', () => {
    expect(infosessionDateToLocalInput(new Date('2027-01-12T19:00:00.000Z'))).toBe('2027-01-12T20:00');
  });

  it('returns null for an invalid value', () => {
    expect(infosessionLocalInputToDate('nope')).toBeNull();
  });
});
