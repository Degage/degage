import { expect, it } from 'vitest';
import { recurringReservationDateLimits, recurringReservationRequestSchema } from '@/domain/recurring-reservation.model';

const schedule = {
  name: 'Weekly use',
  startDate: '2027-02-01',
  endDate: '2027-03-01',
  startTime: '07:15',
  endTime: '11:30',
  intervalWeeks: 4,
  weekdays: ['MONDAY', 'FRIDAY'],
  skipConflicts: false,
};

it('allows a multi-day series with a repeat interval', () => {
  expect(recurringReservationRequestSchema.safeParse(schedule).success).toBe(true);
});

it.each([
  { intervalWeeks: 0 },
  { intervalWeeks: 5 },
  { startTime: '07:05' },
  { endTime: '07:00' },
  { endDate: '2027-01-31' },
  { weekdays: [] },
  { weekdays: ['MONDAY', 'MONDAY'] },
])('rejects invalid recurrence fields %j', (fields) => {
  expect(recurringReservationRequestSchema.safeParse({ ...schedule, ...fields }).success).toBe(false);
});

it('requires a selected weekday within the inclusive date range', () => {
  const singleMonday = { ...schedule, endDate: schedule.startDate };
  expect(recurringReservationRequestSchema.safeParse({ ...singleMonday, weekdays: ['TUESDAY'] }).success).toBe(false);
  expect(recurringReservationRequestSchema.safeParse({ ...singleMonday, weekdays: ['MONDAY'] }).success).toBe(true);
});

it('uses the Brussels calendar for date limits', () => {
  expect(recurringReservationDateLimits(new Date('2027-01-31T23:30:00Z'))).toEqual({
    today: '2027-02-01',
    latestStart: '2027-08-01',
    latestEnd: '2029-02-01',
  });
});
