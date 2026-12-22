'use client';

import { type FormEvent, useEffect, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Button } from '@/app/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/app/components/ui/dialog';
import { Input } from '@/app/components/ui/input';
import { DEGAPP_URL } from '@/app/degapp-connect/paths';
import {
  type RecurringReservation,
  type RecurringReservationRequest,
  recurringReservationDateLimits,
  recurringReservationRequestSchema,
  recurringReservationSchema,
  recurringReservationWeekdays,
} from '@/domain/recurring-reservation.model';
import { RESERVATION_TIMEOUT_MS } from '@/domain/ride.model';

type MutationError = 'conflict' | 'invalid' | 'unavailable' | 'unconfirmed' | 'rejected';

async function changeSeries(endpoint: string, method: 'POST' | 'DELETE', body: RecurringReservationRequest | { id: number }) {
  try {
    const response = await fetch(endpoint, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(RESERVATION_TIMEOUT_MS + 5_000),
    });
    const result = await response.json();
    if (response.ok && result.status === (method === 'POST' ? 'saved' : 'cancelled')) return null;
    if (result.code === 'validation_error') return 'invalid';
    const knownErrors: MutationError[] = ['conflict', 'invalid', 'unavailable', 'rejected'];
    return knownErrors.find((error) => error === result.code) ?? 'unconfirmed';
  } catch {
    return 'unconfirmed';
  }
}

function weekdayLabels(locale: string) {
  const format = new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' });
  return recurringReservationWeekdays.map((day, index) => ({ day, label: format.format(Date.UTC(2026, 0, 5 + index)) }));
}

function NewRecurringReservation({ carName, endpoint, onSaved }: { carName: string; endpoint: string; onSaved: () => void }) {
  const t = useTranslations('carSharingPage.recurring');
  const weekdays = weekdayLabels(useLocale());
  const { today, latestStart, latestEnd } = recurringReservationDateLimits();
  const [open, setOpen] = useState(false);
  const [warning, setWarning] = useState<RecurringReservationRequest | null>(null);
  const [error, setError] = useState<MutationError | null>(null);
  const [saving, setSaving] = useState(false);
  const inFlight = useRef(false);
  const locked = error === 'unconfirmed' || error === 'unavailable';

  async function save(input: RecurringReservationRequest) {
    if (inFlight.current || locked) return;
    inFlight.current = true;
    setSaving(true);
    setError(null);
    setWarning(null);
    try {
      const result = await changeSeries(endpoint, 'POST', input);
      if (result === 'conflict' && !input.skipConflicts) {
        setWarning(input);
      } else if (result) {
        setError(result);
      } else {
        setOpen(false);
        onSaved();
      }
    } finally {
      inFlight.current = false;
      setSaving(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const input = recurringReservationRequestSchema.safeParse({
      name: form.get('name'),
      startDate: form.get('startDate'),
      endDate: form.get('endDate'),
      startTime: form.get('startTime'),
      endTime: form.get('endTime'),
      intervalWeeks: Number(form.get('intervalWeeks')),
      weekdays: form.getAll('weekdays'),
      skipConflicts: false,
    });
    if (input.success) void save(input.data);
    else if (!inFlight.current && !locked) setError('invalid');
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (inFlight.current) return;
        if (next) {
          setWarning(null);
          setError(null);
        }
        setOpen(next);
      }}
    >
      <DialogTrigger asChild>
        <Button type="button" size="sm" variant="outline">
          {t('add')}
        </Button>
      </DialogTrigger>
      <DialogContent showCloseButton={false} className="ph-no-capture ph-mask max-h-[85dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t('add')}</DialogTitle>
          <DialogDescription>{carName}</DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={submit}
          onChange={() => {
            setWarning(null);
            if (!locked) setError(null);
          }}
        >
          <fieldset disabled={saving || locked} className="space-y-4">
            <label className="block space-y-1 text-sm font-medium">
              <span>{t('name')}</span>
              <Input name="name" required />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block space-y-1 text-sm font-medium">
                <span>{t('startDate')}</span>
                <Input name="startDate" type="date" min={today} max={latestStart} required />
              </label>
              <label className="block space-y-1 text-sm font-medium">
                <span>{t('endDate')}</span>
                <Input name="endDate" type="date" min={today} max={latestEnd} required />
              </label>
              <label className="block space-y-1 text-sm font-medium">
                <span>{t('startTime')}</span>
                <Input name="startTime" type="time" step={900} required />
              </label>
              <label className="block space-y-1 text-sm font-medium">
                <span>{t('endTime')}</span>
                <Input name="endTime" type="time" step={900} required />
              </label>
            </div>
            <label className="block max-w-48 space-y-1 text-sm font-medium">
              <span>{t('intervalWeeks')}</span>
              <Input name="intervalWeeks" type="number" min={1} max={50} step={1} defaultValue={1} required />
            </label>
            <fieldset>
              <legend className="mb-1.5 text-sm font-medium">{t('weekdays')}</legend>
              <div className="flex flex-wrap gap-3">
                {weekdays.map(({ day, label }) => (
                  <label key={day} className="flex items-center gap-1.5 text-sm">
                    <input type="checkbox" name="weekdays" value={day} />
                    {label}
                  </label>
                ))}
              </div>
            </fieldset>
          </fieldset>
          {error && (
            <p role="alert" className="text-sm text-red-700">
              {t(error)}
            </p>
          )}
          {warning && (
            <p role="alert" className="text-sm text-[var(--ui-warning-ink)]">
              {t('conflict')}
            </p>
          )}
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline" disabled={saving}>
                {t('close')}
              </Button>
            </DialogClose>
            {warning ? (
              <Button type="button" onClick={() => void save({ ...warning, skipConflicts: true })}>
                {t('bookFreeSlots')}
              </Button>
            ) : (
              <Button type="submit" disabled={saving || locked}>
                {t(saving ? 'saving' : 'create')}
              </Button>
            )}
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function RecurringReservations({ car, onChanged }: { car: { pcId: number; name: string }; onChanged: () => void }) {
  const t = useTranslations('carSharingPage.recurring');
  const locale = useLocale();
  const weekdays = weekdayLabels(locale);
  const dates = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' });
  const [reservations, setReservations] = useState<RecurringReservation[] | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);
  const [notice, setNotice] = useState<'saved' | 'cancelled' | null>(null);
  const [selected, setSelected] = useState<RecurringReservation | null>(null);
  const [cancelError, setCancelError] = useState<MutationError | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const cancelInFlight = useRef(false);
  const cancelBlocked = cancelError === 'unconfirmed' || cancelError === 'unavailable';
  const endpoint = `/api/car-sharing/my-cars/${car.pcId}/recurring-reservations`;
  const degapp = new URL(`reservation/recurring?${new URLSearchParams({ carName: car.name, carId: String(car.pcId) })}`, DEGAPP_URL).href;

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(endpoint, { signal: controller.signal, cache: 'no-store' });
        if (!response.ok) throw new Error('Recurring reservations unavailable');
        const { reservations } = await response.json();
        const parsed = recurringReservationSchema.array().parse(reservations);
        if (!controller.signal.aborted) {
          setReservations(parsed);
          setFailed(false);
        }
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      }
    }
    void load();
    return () => controller.abort();
  }, [endpoint, attempt]);

  function refresh(status: 'saved' | 'cancelled') {
    setNotice(status);
    setAttempt((value) => value + 1);
    onChanged();
  }

  async function cancel() {
    if (!selected || cancelInFlight.current || cancelBlocked) return;
    cancelInFlight.current = true;
    setCancelling(true);
    setCancelError(null);
    try {
      const error = await changeSeries(endpoint, 'DELETE', { id: selected.id });
      if (error) {
        setCancelError(error);
      } else {
        setReservations((rows) => rows?.filter(({ id }) => id !== selected.id) ?? null);
        setSelected(null);
        refresh('cancelled');
      }
    } finally {
      cancelInFlight.current = false;
      setCancelling(false);
    }
  }

  return (
    <section className="mt-8" aria-labelledby="recurring-reservations">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="recurring-reservations" className="text-lg font-bold">
          {t('title')}
        </h2>
        <NewRecurringReservation carName={car.name} endpoint={endpoint} onSaved={() => refresh('saved')} />
      </div>
      {notice && (
        <p role="status" className="mt-3 text-sm text-[var(--ui-success-ink)]">
          {t(notice)}
        </p>
      )}
      {failed ? (
        <p role="status" className="mt-3 text-sm">
          {t('loadError')}{' '}
          <button
            type="button"
            className="underline"
            onClick={() => {
              setFailed(false);
              setAttempt((value) => value + 1);
            }}
          >
            {t('retry')}
          </button>
        </p>
      ) : reservations === null ? (
        <p role="status" className="text-muted-foreground mt-3 text-sm">
          {t('loading')}
        </p>
      ) : reservations.length === 0 ? (
        <p className="text-muted-foreground mt-3 text-sm">{t('empty')}</p>
      ) : (
        <ul className="border-border mt-3 divide-y rounded-2xl border bg-white">
          {reservations.map((series) => (
            <li key={series.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="min-w-0">
                <p className="ph-mask ph-no-capture font-semibold break-words">{series.name}</p>
                <p className="text-muted-foreground text-sm">
                  <span>{dates.formatRange(new Date(series.startDate), new Date(series.endDate))}</span> ·{' '}
                  {t('interval', { count: series.intervalWeeks })} ·{' '}
                  {weekdays
                    .filter(({ day }) => series.weekdays.includes(day))
                    .map(({ label }) => label)
                    .join(', ')}{' '}
                  · {series.startTime}–{series.endTime}
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setCancelError(null);
                  setSelected(series);
                }}
              >
                {t('cancel')}
                <span className="ph-mask ph-no-capture sr-only"> — {series.name}</span>
              </Button>
            </li>
          ))}
        </ul>
      )}
      <a href={degapp} target="_blank" rel="noreferrer" className="mt-3 inline-block text-sm font-medium underline">
        {t('openDegapp')}
      </a>
      <Dialog
        open={selected !== null}
        onOpenChange={(open) => {
          if (!open && !cancelInFlight.current) setSelected(null);
        }}
      >
        <DialogContent showCloseButton={false} className="ph-mask ph-no-capture">
          <DialogHeader>
            <DialogTitle>{t('cancel')}</DialogTitle>
            <DialogDescription>{t('cancelDescription', { name: selected?.name ?? '' })}</DialogDescription>
          </DialogHeader>
          {cancelError && (
            <p role="alert" className="text-sm text-red-700">
              {t(cancelError)}
            </p>
          )}
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline" disabled={cancelling}>
                {t('close')}
              </Button>
            </DialogClose>
            <Button type="button" variant="destructive" onClick={() => void cancel()} disabled={cancelling || cancelBlocked}>
              {t(cancelling ? 'cancelling' : 'confirmCancel')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
