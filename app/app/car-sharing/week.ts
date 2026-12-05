import type { RideStatus } from '@/domain/ride.model';

import { degappDateTime, formatDegappDay, formatDegappTime } from '@/app/car-sharing/degapp-time';

export type WeekDay = {
  key: string;
  start: Date;
  end: Date;
  label: string;
};

export type WeekRide = {
  carPcId: number;
  status: RideStatus;
  startsAt: Date;
  endsAt: Date;
};

const addCivilDays = (isoDate: string, days: number): string => {
  const [year, month, day] = isoDate.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
};

const civilDaysBetween = (startIsoDate: string, endIsoDate: string): number => {
  const [sy, sm, sd] = startIsoDate.split('-').map(Number);
  const [ey, em, ed] = endIsoDate.split('-').map(Number);
  const diffMs = Date.UTC(ey, em - 1, ed) - Date.UTC(sy, sm - 1, sd);
  return Math.max(0, Math.round(diffMs / 86_400_000));
};

export const daysAroundPeriod = (period: { from: string; until: string }): WeekDay[] => {
  const firstDay = addCivilDays(period.from.slice(0, 10), -1);
  const lastDay = addCivilDays(period.until.slice(0, 10), 1);
  const count = civilDaysBetween(firstDay, lastDay) + 1;
  return Array.from({ length: count }, (_, index) => {
    const key = addCivilDays(firstDay, index);
    const start = degappDateTime(`${key} 00:00`);
    const end = degappDateTime(`${addCivilDays(key, 1)} 00:00`);
    if (!start || !end) return null;
    return { key, start, end, label: formatDegappDay(start) };
  }).flatMap((column) => (column ? [column] : []));
};

export const rangesOverlap = (start: Date, end: Date, otherStart: Date, otherEnd: Date): boolean => start < otherEnd && end > otherStart;

// The cell draws 07:00–23:00. A reservation outside that window is clipped to the edge of the track.
const TRACK_START = '07:00';
const TRACK_END = '23:00';

export type TrackBlock = {
  left: number;
  width: number;
  label: string;
};

const trackBounds = (day: WeekDay): { start: Date; end: Date } | null => {
  const start = degappDateTime(`${day.key} ${TRACK_START}`);
  const end = degappDateTime(`${day.key} ${TRACK_END}`);
  if (!start || !end || end <= start) return null;
  return { start, end };
};

const percent = (value: number): number => Math.round(value * 10) / 10;

export const blockOnTrack = (start: Date, end: Date, day: WeekDay): TrackBlock | null => {
  const bounds = trackBounds(day);
  if (!bounds || !rangesOverlap(start, end, bounds.start, bounds.end)) return null;
  const visibleStart = start > bounds.start ? start : bounds.start;
  const visibleEnd = end < bounds.end ? end : bounds.end;
  const span = bounds.end.getTime() - bounds.start.getTime();
  const left = ((visibleStart.getTime() - bounds.start.getTime()) / span) * 100;
  const width = ((visibleEnd.getTime() - visibleStart.getTime()) / span) * 100;
  if (width <= 0) return null;
  return {
    left: percent(left),
    width: percent(width),
    label: `${formatDegappTime(visibleStart)}–${formatDegappTime(visibleEnd)}`,
  };
};

export const rideBlock = (ride: WeekRide, day: WeekDay): TrackBlock | null => {
  if (ride.status === 'declined') return null;
  return blockOnTrack(ride.startsAt, ride.endsAt, day);
};

export const periodBlock = (period: { from: string; until: string }, day: WeekDay): TrackBlock | null => {
  const from = degappDateTime(period.from);
  const until = degappDateTime(period.until);
  if (!from || !until) return null;
  return blockOnTrack(from, until, day);
};
