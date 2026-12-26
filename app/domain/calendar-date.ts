import { tz } from '@date-fns/tz';
import { format } from 'date-fns';
import * as z from 'zod';

const CALENDAR_TIME_ZONE = 'Europe/Brussels';

/**
 * A day without a time or a time zone, as `YYYY-MM-DD`. Use it for anything a person reads off a calendar or a document.
 * It stays the same day in every time zone, and compares and sorts as a plain string.
 */
export const calendarDateSchema = z.iso.date();

export type CalendarDate = z.infer<typeof calendarDateSchema>;

export const isCalendarDate = (value: unknown): value is CalendarDate => calendarDateSchema.safeParse(value).success;

/** Prisma reads and writes a `@db.Date` column as midnight UTC. */
export const calendarDateToDb = (date: CalendarDate): Date => new Date(`${date}T00:00:00.000Z`);

export const dbDateToCalendarDate = (date: Date): CalendarDate => date.toISOString().slice(0, 10);

export const calendarDateToday = (now: Date = new Date()): CalendarDate => format(now, 'yyyy-MM-dd', { in: tz(CALENDAR_TIME_ZONE) });

export const calendarYear = (date: CalendarDate): number => Number(date.slice(0, 4));

export const startOfCalendarMonth = (date: CalendarDate): CalendarDate => `${date.slice(0, 7)}-01`;

/** A day the target month does not have rolls over into the next month: 31 January plus one month is 3 March. */
export const addCalendarMonths = (date: CalendarDate, months: number): CalendarDate => {
  const [year, month, day] = date.split('-').map(Number) as [number, number, number];
  return dbDateToCalendarDate(new Date(Date.UTC(year, month - 1 + months, day)));
};

export const addCalendarYears = (date: CalendarDate, years: number): CalendarDate => addCalendarMonths(date, years * 12);

export const formatCalendarDate = (date: CalendarDate, locale?: string, options: Intl.DateTimeFormatOptions = {}): string =>
  calendarDateToDb(date).toLocaleDateString(locale, { ...options, timeZone: 'UTC' });
