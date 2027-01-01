import { tz } from '@date-fns/tz';
import { addMonths, format } from 'date-fns';
import { z } from 'zod';
import { PLAY_TIME_ZONE } from './play-connector.model';

export const MAX_RECURRING_INTERVAL_WEEKS = 4;

export const recurringReservationWeekdays = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'] as const;
export type RecurringReservationWeekday = (typeof recurringReservationWeekdays)[number];

export const recurringReservationSchema = z.object({
  id: z.int().positive(),
  name: z.string().trim().min(1),
  startDate: z.iso.date(),
  endDate: z.iso.date(),
  startTime: z.iso.time({ precision: -1 }),
  endTime: z.iso.time({ precision: -1 }),
  intervalWeeks: z.int().positive(),
  weekdays: z.array(z.enum(recurringReservationWeekdays)).min(1).max(7),
});

export type RecurringReservation = z.infer<typeof recurringReservationSchema>;

const quarterHourTime = z.iso.time({ precision: -1 }).regex(/:(00|15|30|45)$/);

function hasMatchingWeekday({ startDate, endDate, weekdays }: Pick<RecurringReservation, 'startDate' | 'endDate' | 'weekdays'>) {
  const start = new Date(startDate);
  const durationDays = (new Date(endDate).getTime() - start.getTime()) / 86_400_000;
  const startWeekday = (start.getUTCDay() + 6) % 7;
  return weekdays.some((day) => {
    const daysUntilWeekday = (recurringReservationWeekdays.indexOf(day) - startWeekday + 7) % 7;
    return daysUntilWeekday <= durationDays;
  });
}

export const recurringReservationRequestSchema = recurringReservationSchema
  .omit({ id: true })
  .extend({
    startTime: quarterHourTime,
    endTime: quarterHourTime,
    intervalWeeks: z.int().min(1).max(MAX_RECURRING_INTERVAL_WEEKS),
    skipConflicts: z.boolean(),
  })
  .strict()
  .refine(({ startDate, endDate, startTime, endTime }) => startDate <= endDate && startTime < endTime)
  .refine(({ weekdays }) => new Set(weekdays).size === weekdays.length)
  .refine(hasMatchingWeekday, { path: ['weekdays'], error: 'noMatchingWeekday' });

export type RecurringReservationRequest = z.infer<typeof recurringReservationRequestSchema>;

export function recurringReservationDateLimits(now = new Date()) {
  const inBrussels = tz(PLAY_TIME_ZONE);
  const civilDate = (date: Date) => format(date, 'yyyy-MM-dd', { in: inBrussels });
  return {
    today: civilDate(now),
    latestStart: civilDate(addMonths(now, 6, { in: inBrussels })),
    latestEnd: civilDate(addMonths(now, 24, { in: inBrussels })),
  };
}
