import { format } from 'date-fns';

import type { CalendarDate } from '@/domain/calendar-date';

/** For the `Calendar` picker only, which works with local midnight. Anything that is stored or sent stays a `CalendarDate`. */
export function formatDateForInput(value: Date): CalendarDate {
  return format(value, 'yyyy-MM-dd');
}

/** The local midnight the `Calendar` picker needs to select a day. Never send it to the server. */
export function parseDateInput(value: string): Date | null {
  const t = value.trim();
  if (!t) return null;
  const parts = t.split('-').map((x) => Number.parseInt(x, 10));
  if (parts.length !== 3) return null;
  const [y, m, d] = parts;
  if (!Number.isFinite(y) || !Number.isFinite(m) || !Number.isFinite(d)) return null;
  return new Date(y, m - 1, d);
}
