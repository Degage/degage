'use client';

import type { ReactNode } from 'react';
import { Heart } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/app/components/ui/tooltip';
import { type TrackBlock, type WeekRide, blockOnTrack, daysAroundPeriod, periodBlock, rangesOverlap } from '@/app/car-sharing/week';
import { formatDegappTime } from '@/app/car-sharing/degapp-time';
import type { UpcomingRide } from '@/domain/ride.model';
import type { CarSearchResult } from '@/domain/car-search.model';

type CarSharingWeekGridProps = {
  cars: CarSearchResult[];
  reservations?: UpcomingRide[];
  rides: WeekRide[];
  period: { from: string; until: string };
};

const TICKS = [25, 50, 75];

export function Track({ children }: { children: ReactNode }) {
  return (
    <div className="bg-secondary relative h-5 rounded-sm">
      {TICKS.map((position) => (
        <span key={position} className="bg-secondary/80 pointer-events-none absolute inset-y-0 w-px" style={{ left: `${position}%` }} />
      ))}
      {children}
    </div>
  );
}

export function Block({ block, className }: { block: TrackBlock; className: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label={block.label}
          className={`absolute inset-y-0 hover:opacity-80 ${className}`}
          style={{ left: `${block.left}%`, width: `${block.width}%` }}
        />
      </TooltipTrigger>
      <TooltipContent>{block.label}</TooltipContent>
    </Tooltip>
  );
}

export function CarSharingWeekGrid({ cars, rides, period, reservations = [] }: CarSharingWeekGridProps) {
  const t = useTranslations('carSharingPage');
  const days = daysAroundPeriod(period);

  const idsByName = new Map(cars.map((car) => [car.name.toLowerCase(), car.pcId]));
  for (const ride of reservations) {
    if (ride.carPcId !== null) idsByName.set(ride.carName.toLowerCase(), ride.carPcId);
  }
  type Interval = Pick<WeekRide, 'startsAt' | 'endsAt'> & { label?: string };
  type Row = { name: string; isFavourite: boolean; inResults: boolean; intervals: Map<string, Interval> };
  const rows = new Map<number | string, Row>();
  for (const car of cars) rows.set(car.pcId, { ...car, inResults: true, intervals: new Map() });
  const intervalKey = (ride: Interval) => `${ride.startsAt.getTime()}-${ride.endsAt.getTime()}`;
  for (const ride of rides) {
    if (ride.status !== 'declined') rows.get(ride.carPcId)?.intervals.set(intervalKey(ride), ride);
  }
  for (const ride of reservations) {
    const name = ride.carName.toLowerCase();
    const key = ride.carPcId ?? idsByName.get(name) ?? name;
    const row = rows.get(key) ?? { name: ride.carName, isFavourite: false, inResults: false, intervals: new Map<string, Interval>() };
    const status = t(ride.status === 'requested' ? 'reservations.pending' : 'reservations.accepted');
    row.intervals.delete(intervalKey(ride));
    row.intervals.set(String(ride.reservationPcId), { ...ride, label: `${t('reservations.title')} · ${status}` });
    rows.set(key, row);
  }

  return (
    <div className="border-border mt-6 overflow-x-auto rounded-2xl border bg-white">
      <div className="border-border text-muted-foreground flex flex-wrap items-center gap-x-4 gap-y-2 border-b px-3 py-2 text-xs">
        <span className="inline-flex items-center gap-1.5">
          <span className="bg-foreground inline-block h-2.5 w-4 rounded-sm" />
          {t('reserved')}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-4 rounded-sm bg-[var(--public-brand)]" />
          {t('searched')}
        </span>
        {reservations.length > 0 && (
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-4 rounded-sm bg-teal-700" />
            {t('reservations.title')}
          </span>
        )}
        <span className="text-muted-foreground">7:00–23:00</span>
      </div>
      <TooltipProvider>
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-border text-muted-foreground border-b">
              <th className="w-36 px-3 py-2 font-medium" />
              {days.map((day) => (
                <th key={day.key} className="min-w-[6.5rem] px-1.5 py-2 font-medium">
                  {day.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from(rows, ([key, car]) => (
              <tr key={key} className="border-border border-b last:border-b-0">
                <th scope="row" className="text-foreground w-36 px-3 py-2 font-medium whitespace-nowrap">
                  <span className="inline-flex items-center gap-1.5">
                    {car.isFavourite ? (
                      <Heart
                        className="h-3.5 w-3.5 shrink-0 fill-[var(--public-brand)] text-[var(--public-brand)]"
                        aria-label={t('favourite')}
                      />
                    ) : null}
                    <span>{car.name}</span>
                  </span>
                </th>
                {days.map((day) => {
                  const searched = car.inResults ? periodBlock(period, day) : null;
                  const blocks: ReactNode[] = [];
                  const afterHours: ReactNode[] = [];
                  for (const [interval, ride] of car.intervals) {
                    if (!rangesOverlap(ride.startsAt, ride.endsAt, day.start, day.end)) continue;
                    const block = blockOnTrack(ride.startsAt, ride.endsAt, day);
                    if (block) {
                      blocks.push(
                        <Block
                          key={interval}
                          className={ride.label ? 'z-30 bg-teal-700' : 'bg-foreground z-20'}
                          block={ride.label ? { ...block, label: `${ride.label} · ${block.label}` } : block}
                        />,
                      );
                    } else if (ride.label) {
                      const from = formatDegappTime(ride.startsAt > day.start ? ride.startsAt : day.start);
                      const until = ride.endsAt >= day.end ? '24:00' : formatDegappTime(ride.endsAt);
                      afterHours.push(
                        <span key={interval} className="block text-xs text-teal-800">
                          {ride.label} · {from}–{until}
                        </span>,
                      );
                    }
                  }
                  return (
                    <td key={day.key} className="px-1.5 py-2">
                      <Track>
                        {searched ? <Block block={searched} className="z-10 bg-[var(--public-brand)]" /> : null}
                        {blocks}
                      </Track>
                      {afterHours}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </TooltipProvider>
    </div>
  );
}
