'use client';

import { FormEvent, useRef, useState } from 'react';
import { Heart, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';

import { CarThumbnail } from './car-thumbnail';
import { degappDateTime } from './degapp-time';
import { ReservationDialog } from './reservation-dialog';
import { CarSharingWeekGrid } from '@/app/car-sharing/week-grid';
import { type WeekRide, daysAroundPeriod } from '@/app/car-sharing/week';
import { CAR_WEEK_LIMIT } from '@/domain/car-calendar.model';
import type { CarSearchResult } from '@/domain/car-search.model';
import { type RideStatus, type UpcomingRide, upcomingRideSchema } from '@/domain/ride.model';

const pad = (value: number): string => String(value).padStart(2, '0');

const toLocalInput = (date: Date): string =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;

const defaultPeriod = (): { from: string; until: string } => {
  const from = new Date();
  from.setDate(from.getDate() + 1);
  from.setHours(10, 0, 0, 0);
  const until = new Date(from);
  until.setDate(until.getDate() + 1);
  until.setHours(18, 0, 0, 0);
  return { from: toLocalInput(from), until: toLocalInput(until) };
};

const fieldClassName =
  'mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 outline-none focus:border-[var(--public-brand)]';

const buttonClassName = [
  'rounded-full bg-[var(--public-brand)] px-5 py-2 text-sm font-semibold text-white',
  'hover:bg-[var(--public-brand-hover)] disabled:opacity-60',
].join(' ');

type CalendarResponse = {
  available?: boolean;
  rides?: Array<{ carPcId: number; status: RideStatus; startsAt: string; endsAt: string }>;
};

export function CarSharingSearchForm({ onBooked }: { onBooked?: () => void }) {
  const t = useTranslations('carSharingPage');
  const [period, setPeriod] = useState(defaultPeriod);
  const [viewedPeriod, setViewedPeriod] = useState(period);
  const [reservations, setReservations] = useState<UpcomingRide[]>([]);
  const [reservationsFailed, setReservationsFailed] = useState(false);
  const [bookedCars, setBookedCars] = useState<number[]>([]);
  const [results, setResults] = useState<{ cars: CarSearchResult[]; searchId?: string } | null>(null);
  const [searching, setSearching] = useState(false);
  const [failed, setFailed] = useState(false);
  const [week, setWeek] = useState<'hidden' | 'loading' | 'ready' | 'unavailable'>('hidden');
  const [weekRides, setWeekRides] = useState<WeekRide[]>([]);
  const requestId = useRef(0);

  const loadReservations = async (window: typeof period, id: number) => {
    try {
      const days = daysAroundPeriod(window);
      const query = new URLSearchParams({
        view: 'calendar',
        from: days[0].start.toISOString(),
        until: days[days.length - 1].end.toISOString(),
      });
      const response = await fetch(`/api/car-sharing/reservations?${query}`);
      if (!response.ok) throw new Error('reservations failed');
      const data = await response.json();
      const rows = upcomingRideSchema.array().parse(data.reservations);
      if (id === requestId.current) setReservations(rows);
    } catch {
      if (id === requestId.current) setReservationsFailed(true);
    }
  };

  const loadWeek = async (nearest: CarSearchResult[], id: number) => {
    if (nearest.length === 0) {
      setWeek('hidden');
      return;
    }
    setWeek('loading');
    try {
      const response = await fetch('/api/car-sharing/calendar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pcIds: nearest.map((car) => car.pcId) }),
      });
      if (!response.ok) throw new Error('calendar failed');
      const data = (await response.json()) as CalendarResponse;
      if (id !== requestId.current) return;
      if (!data.available) {
        setWeekRides([]);
        setWeek('unavailable');
        return;
      }
      setWeekRides(
        (data.rides ?? []).map((ride) => ({
          carPcId: ride.carPcId,
          status: ride.status,
          startsAt: new Date(ride.startsAt),
          endsAt: new Date(ride.endsAt),
        })),
      );
      setWeek('ready');
    } catch {
      if (id !== requestId.current) return;
      setWeekRides([]);
      setWeek('unavailable');
    }
  };

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const id = ++requestId.current;
    setViewedPeriod(period);
    setReservations([]);
    setReservationsFailed(false);
    setBookedCars([]);
    setSearching(true);
    setFailed(false);
    setResults(null);
    setWeek('hidden');
    setWeekRides([]);

    try {
      const response = await fetch('/api/car-sharing/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(period),
      });
      if (!response.ok) throw new Error('search failed');
      const data = (await response.json()) as { cars?: CarSearchResult[]; searchId?: string };
      const found = data.cars ?? [];
      if (id !== requestId.current) return;
      setResults({ cars: found, searchId: data.searchId });
      void loadReservations(period, id);
      void loadWeek(found.slice(0, CAR_WEEK_LIMIT), id);
    } catch {
      if (id !== requestId.current) return;
      setResults(null);
      setFailed(true);
      setWeek('hidden');
    } finally {
      if (id === requestId.current) setSearching(false);
    }
  };

  const cars = results?.cars ?? null;
  const isLoading = searching || (cars !== null && week === 'loading');
  const weekCars = (cars ?? []).slice(0, CAR_WEEK_LIMIT);
  const from = degappDateTime(viewedPeriod.from);
  const until = degappDateTime(viewedPeriod.until);
  const tileCars = (cars ?? []).filter(
    (car) =>
      ((car.isAvailable ?? true) || car.isFavourite) &&
      !bookedCars.includes(car.pcId) &&
      !reservations.some((ride) => ride.carPcId === car.pcId && from && until && ride.startsAt < until && ride.endsAt > from),
  );

  function bookingCompleted(carPcId: number) {
    setBookedCars((current) => [...current, carPcId]);
    setReservationsFailed(false);
    void loadReservations(viewedPeriod, ++requestId.current);
    onBooked?.();
  }

  return (
    <div className="mt-8">
      <form className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end" onSubmit={onSubmit}>
        <label className="text-sm font-medium text-stone-700">
          {t('from')}
          <input
            className={fieldClassName}
            type="datetime-local"
            value={period.from}
            onChange={(event) => setPeriod((current) => ({ ...current, from: event.target.value }))}
            required
          />
        </label>
        <label className="text-sm font-medium text-stone-700">
          {t('until')}
          <input
            className={fieldClassName}
            type="datetime-local"
            value={period.until}
            onChange={(event) => setPeriod((current) => ({ ...current, until: event.target.value }))}
            required
          />
        </label>
        <button className={buttonClassName} type="submit" disabled={isLoading}>
          {isLoading ? t('searching') : t('search')}
        </button>
      </form>

      {failed ? <p className="mt-4 text-sm text-red-700">{t('error')}</p> : null}
      {bookedCars.length > 0 && (
        <p role="status" className="mt-4 text-sm text-green-800">
          {t('booking.saved')}{' '}
          <Link className="font-medium underline" href="/app/car-sharing/reservations">
            {t('reservations.title')}
          </Link>
        </p>
      )}

      {isLoading ? (
        <div className="mt-10 flex items-center justify-center gap-2.5 text-sm text-stone-500" role="status" aria-live="polite">
          <Loader2 className="h-5 w-5 animate-spin text-[var(--public-brand)]" />
          <span>{t('searching')}</span>
        </div>
      ) : null}

      {!isLoading && cars ? (
        <div className="animate-in fade-in-0 slide-in-from-bottom-2 duration-300">
          {tileCars.length === 0 ? (
            <p className="mt-6 text-sm text-stone-600">{t('empty')}</p>
          ) : (
            <ul className="mt-6 grid gap-4 sm:grid-cols-2">
              {tileCars.map((car) => {
                const facts = [
                  car.year,
                  car.fuel,
                  car.seats ? t('seats', { count: car.seats }) : null,
                  car.doors ? t('doors', { count: car.doors }) : null,
                ].filter((fact) => fact != null);
                const isAvailable = car.isAvailable ?? true;
                return (
                  <li
                    key={car.pcId}
                    className={`rounded-2xl border p-4 ${isAvailable ? 'border-stone-200 bg-white' : 'border-stone-200/80 bg-stone-50/70'}`}
                  >
                    <div className="flex items-start gap-3">
                      <CarThumbnail pcId={car.pcId} name={car.name} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="flex items-center gap-1.5 font-semibold text-stone-900">
                              {car.isFavourite ? (
                                <Heart
                                  className="h-4 w-4 shrink-0 fill-[var(--public-brand)] text-[var(--public-brand)]"
                                  aria-label={t('favourite')}
                                />
                              ) : null}
                              <span className="truncate">{car.name}</span>
                              {car.category ? <span className="text-xs font-medium text-stone-400">{car.category}</span> : null}
                            </p>
                            {car.brandModel ? <p className="truncate text-sm text-stone-500">{car.brandModel}</p> : null}
                          </div>
                          <div className="shrink-0 text-right">
                            <p className="text-sm font-medium text-stone-700">{t('distance', { distance: car.distanceKm })}</p>
                            <span
                              className={`mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-medium ${
                                isAvailable ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {t(isAvailable ? 'available' : 'unavailable')}
                            </span>
                          </div>
                        </div>
                        {car.vehicleKind ? <p className="mt-2 text-sm text-stone-600">{car.vehicleKind}</p> : null}
                        {facts.length > 0 ? <p className="mt-0.5 text-sm text-stone-600">{facts.join(' · ')}</p> : null}
                      </div>
                    </div>
                    {isAvailable && from && until && from < until && from > new Date() ? (
                      <ReservationDialog
                        key={`${car.pcId}:${viewedPeriod.from}:${viewedPeriod.until}`}
                        carName={car.name}
                        range={[from, until]}
                        booking={{ carPcId: car.pcId, from: viewedPeriod.from, until: viewedPeriod.until, searchId: results?.searchId }}
                        onComplete={() => bookingCompleted(car.pcId)}
                      />
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}

          {week === 'unavailable' ? <p className="mt-4 text-sm text-stone-600">{t('weekUnavailable')}</p> : null}
          {reservationsFailed ? <p className="mt-4 text-sm text-stone-600">{t('reservations.error')}</p> : null}
          {week === 'ready' || reservations.length > 0 ? (
            <CarSharingWeekGrid cars={week === 'ready' ? weekCars : []} rides={weekRides} period={viewedPeriod} reservations={reservations} />
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
