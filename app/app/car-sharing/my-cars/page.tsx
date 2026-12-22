'use client';

import { tz } from '@date-fns/tz';
import { format, startOfWeek } from 'date-fns';
import { ExternalLink } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';

import type { OwnedCar } from '@/actions/car/owned-cars';
import { TooltipProvider } from '@/app/components/ui/tooltip';
import { Button } from '@/app/components/ui/button';
import { DEGAPP_URL } from '@/app/degapp-connect/paths';
import { PLAY_TIME_ZONE } from '@/domain/play-connector.model';
import { CAR_SHARING_MY_CARS_PATH } from '../access';
import CarSharingGate from '../gate';
import { CarSharingPageFrame } from '../car-sharing-page-frame';
import { Reservations } from '../reservations';
import { addCivilDays } from '../week';
import { Block, Track } from '../week-grid';
import { OwnedCarsFeedback } from './feedback';
import { loadOwnedCars } from './load-owned-cars';

const colors = {
  pending: 'bg-amber-400',
  confirmed: 'bg-stone-900',
  ownPending: 'bg-teal-300',
  ownConfirmed: 'bg-teal-700',
};

function currentMonday() {
  const inBrussels = tz(PLAY_TIME_ZONE);
  return format(startOfWeek(new Date(), { weekStartsOn: 1, in: inBrussels }), 'yyyy-MM-dd', { in: inBrussels });
}

function slotTime(slot: number) {
  const minutes = 7 * 60 + slot * 15;
  return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`;
}

function OwnerWeek({ week, monday }: { week: NonNullable<OwnedCar['week']>; monday: string }) {
  const t = useTranslations('carSharingPage.myCars');
  const locale = useLocale();
  const dayFormat = new Intl.DateTimeFormat(locale, { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
  const days = Array.from({ length: 7 }, (_, index) => addCivilDays(monday, index));

  return (
    <div className="mt-4 overflow-x-auto rounded-2xl border border-stone-200 bg-white">
      <div className="flex flex-wrap gap-x-4 gap-y-2 border-b border-stone-200 px-3 py-2 text-xs text-stone-600">
        {(Object.keys(colors) as (keyof typeof colors)[]).map((status) => (
          <span key={status} className="inline-flex items-center gap-1.5">
            <span className={`inline-block h-2.5 w-4 rounded-sm ${colors[status]}`} />
            {t(status)}
          </span>
        ))}
        <span>7:00–24:00</span>
      </div>
      <TooltipProvider>
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-stone-200 text-stone-600">
              {days.map((day) => (
                <th scope="col" key={day} className="min-w-[6.5rem] px-1.5 py-2 font-medium">
                  {dayFormat.format(new Date(day))}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              {week.map((blocks, index) => (
                <td key={days[index]} className="px-1.5 py-2">
                  <Track>
                    {blocks.map((block) => (
                      <Block
                        key={block.startSlot}
                        className={colors[block.status]}
                        block={{
                          left: (block.startSlot / 68) * 100,
                          width: ((block.endSlot - block.startSlot) / 68) * 100,
                          label: `${t(block.status)} · ${slotTime(block.startSlot)}–${slotTime(block.endSlot)}`,
                        }}
                      />
                    ))}
                  </Track>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </TooltipProvider>
    </div>
  );
}

function MyCarsContent() {
  const t = useTranslations('carSharingPage');
  const [monday, setMonday] = useState(currentMonday);
  const [state, setState] = useState<{ cars: OwnedCar[]; monday: string } | 'loading' | 'error'>('loading');
  const [selectedId, setSelectedId] = useState<number>();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    void loadOwnedCars(controller.signal, monday).then(
      (cars) => {
        if (!controller.signal.aborted) setState({ cars, monday });
      },
      () => {
        if (!controller.signal.aborted) setState('error');
      },
    );
    return () => controller.abort();
  }, [monday, attempt]);

  const cars = typeof state === 'object' ? state.cars : [];
  const car = cars.find((item) => item.pcId === selectedId) ?? cars[0];
  const loading = state === 'loading' || (typeof state === 'object' && state.monday !== monday);

  return (
    <CarSharingPageFrame active={CAR_SHARING_MY_CARS_PATH}>
      <h1 className="text-foreground text-[28px] leading-tight font-bold tracking-tight">{t('myCars.title')}</h1>
      <section className="mt-6" aria-labelledby="incoming-requests">
        <h2 id="incoming-requests" className="text-xl font-bold">
          {t('reservations.incoming')}
        </h2>
        <Reservations view="incoming" onDecision={() => setAttempt((value) => value + 1)} />
      </section>
      <section className="mt-8" aria-labelledby="owned-rides-attention">
        <h2 id="owned-rides-attention" className="text-xl font-bold">
          {t('reservations.attention')}
        </h2>
        <Reservations view="owned-attention" />
      </section>
      <section className="mt-8" aria-label={t('myCars.calendar')}>
        {car && (
          <>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              {cars.length > 1 ? (
                <label className="flex items-center gap-2 text-sm font-semibold text-stone-900">
                  {t('myCars.car')}
                  <select
                    className="rounded-md border border-stone-300 bg-white px-3 py-2"
                    value={car.pcId}
                    onChange={(event) => setSelectedId(Number(event.target.value))}
                  >
                    {cars.map((item) => (
                      <option key={item.pcId} value={item.pcId}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                </label>
              ) : (
                <h2 className="text-lg font-bold text-stone-900">{car.name}</h2>
              )}
              <a
                className="inline-flex items-center gap-1 text-sm font-semibold text-[var(--public-brand)] underline"
                href={new URL(`calendar/car/index?${new URLSearchParams({ id: String(car.pcId), carName: car.name })}`, DEGAPP_URL).href}
                target="_blank"
                rel="noopener noreferrer"
              >
                {t('myCars.openInDegapp')}
                <ExternalLink className="size-3.5" aria-hidden />
              </a>
            </div>
            <div className="mb-4 flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => setMonday((date) => addCivilDays(date, -7))}>
                {t('myCars.previousWeek')}
              </Button>
              <Button variant="outline" onClick={() => setMonday((date) => addCivilDays(date, 7))}>
                {t('myCars.nextWeek')}
              </Button>
            </div>
          </>
        )}
        {loading ? <OwnedCarsFeedback message={t('weekLoading')} /> : null}
        {state === 'error' ? (
          <OwnedCarsFeedback
            message={t('myCars.loadError')}
            retry={() => {
              setState('loading');
              setAttempt((value) => value + 1);
            }}
          />
        ) : null}
        {!loading && typeof state === 'object' && !car && <p>{t('myCars.empty')}</p>}
        {!loading && car && (car.week ? <OwnerWeek week={car.week} monday={monday} /> : <p role="status">{t('myCars.calendarError')}</p>)}
      </section>
    </CarSharingPageFrame>
  );
}

export default function MyCarsPage() {
  return (
    <CarSharingGate>
      <MyCarsContent />
    </CarSharingGate>
  );
}
