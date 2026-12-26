import { describe, expect, it } from 'vitest';

import {
  addCalendarMonths,
  addCalendarYears,
  calendarDateSchema,
  calendarDateToDb,
  calendarDateToday,
  calendarYear,
  dbDateToCalendarDate,
  formatCalendarDate,
  startOfCalendarMonth,
} from '@/domain/calendar-date';
import { inTimeZone } from '../setup/time-zone';

const TIME_ZONES = ['UTC', 'Europe/Brussels', 'America/New_York', 'Pacific/Auckland'];

describe('calendarDateSchema', () => {
  it('accepts a day', () => {
    expect(calendarDateSchema.parse('2028-02-29')).toBe('2028-02-29');
  });

  it.each(['2027-02-29', '2027-3-1', '01/03/2027', '2027-03-01T00:00:00.000Z', '2027-02-28T23:00:00.000Z', ''])('rejects "%s"', (value) => {
    expect(calendarDateSchema.safeParse(value).success).toBe(false);
  });

  it('rejects a Date, which has a time', () => {
    expect(calendarDateSchema.safeParse(new Date()).success).toBe(false);
  });
});

describe.each(TIME_ZONES)('calendar dates in %s', (timeZone) => {
  it('survive a round trip through the database', async () => {
    const stored = await inTimeZone(timeZone, () => calendarDateToDb('2027-03-01'));
    expect(stored.toISOString()).toBe('2027-03-01T00:00:00.000Z');
    expect(await inTimeZone(timeZone, () => dbDateToCalendarDate(stored))).toBe('2027-03-01');
  });

  it('are shown as the same day', async () => {
    expect(await inTimeZone(timeZone, () => formatCalendarDate('2027-03-01', 'en-GB'))).toBe('01/03/2027');
    expect(await inTimeZone(timeZone, () => formatCalendarDate('2027-03-01', 'en-GB', { day: 'numeric', month: 'long' }))).toBe('1 March');
  });

  it('add months and years without moving the day', async () => {
    expect(await inTimeZone(timeZone, () => addCalendarMonths('2026-11-01', 5))).toBe('2027-04-01');
    expect(await inTimeZone(timeZone, () => addCalendarYears('2027-03-28', -1))).toBe('2026-03-28');
  });

  it('take today from the calendar in Belgium', async () => {
    expect(await inTimeZone(timeZone, () => calendarDateToday(new Date('2026-12-27T22:59:00.000Z')))).toBe('2026-12-27');
    expect(await inTimeZone(timeZone, () => calendarDateToday(new Date('2026-12-27T23:00:00.000Z')))).toBe('2026-12-28');
    expect(await inTimeZone(timeZone, () => calendarDateToday(new Date('2026-07-01T22:00:00.000Z')))).toBe('2026-07-02');
  });
});

describe('calendar date parts', () => {
  it('returns the year', () => {
    expect(calendarYear('2020-01-01')).toBe(2020);
  });

  it('returns the first day of the month', () => {
    expect(startOfCalendarMonth('2028-02-29')).toBe('2028-02-01');
  });

  it('rolls over when the target month is too short', () => {
    expect(addCalendarMonths('2027-01-31', 1)).toBe('2027-03-03');
    expect(addCalendarYears('2028-02-29', 1)).toBe('2029-03-01');
  });
});
