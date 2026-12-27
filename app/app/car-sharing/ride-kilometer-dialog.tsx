'use client';

import { type FormEvent, useEffect, useRef, useState } from 'react';
import { useFormatter, useTranslations } from 'next-intl';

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
  type KilometerEntryContext,
  type RideKilometerForm,
  type RideKilometerRequest,
  rideKilometerFormSchema,
  rideKilometersSchema,
} from '@/domain/ride-kilometers.model';
import { RESERVATION_TIMEOUT_MS } from '@/domain/ride.model';
import { estimateRideCost } from '@/domain/ride-tariff';

type KilometerError = 'failed' | 'unavailable' | 'unverified' | 'rejected';

export function RideKilometerDialog({
  id,
  carName,
  dateRange,
  borrowerName,
  context,
  onSaved,
}: {
  id: number;
  carName: string;
  dateRange: string;
  borrowerName?: string;
  context: KilometerEntryContext;
  onSaved: (summary: string) => void;
}) {
  const t = useTranslations('carSharingPage.kilometers');
  const format = useFormatter();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<RideKilometerForm | null>(null);
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [noDamage, setNoDamage] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<KilometerError | null>(null);
  const inFlight = useRef(false);
  const endpoint = `/api/car-sharing/reservations/${id}/kilometers`;
  const recorded = context === 'recorded';

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    async function read() {
      try {
        const response = await fetch(`${endpoint}?context=${context}`, { signal: controller.signal, cache: 'no-store' });
        if (!response.ok) {
          if (!controller.signal.aborted) setError(response.status === 404 ? 'unavailable' : 'failed');
          return;
        }
        const loaded = rideKilometerFormSchema.parse(await response.json());
        if (controller.signal.aborted) return;
        setStart(loaded.startKm?.toString() ?? '');
        setEnd(loaded.endKm?.toString() ?? '');
        setForm(loaded);
      } catch {
        if (!controller.signal.aborted) setError('failed');
      }
    }
    void read();
    return () => controller.abort();
  }, [open, endpoint, context]);

  const readings = rideKilometersSchema.safeParse({ startKm: start === '' ? null : Number(start), endKm: end === '' ? null : Number(end) });
  const km = readings.success ? readings.data.endKm - readings.data.startKm : null;
  const distance = km === null ? null : t('distance', { km });
  const estimate =
    km === null || !form?.tariff
      ? null
      : t('estimatedCost', { amount: format.number(estimateRideCost(km, form.tariff) / 100, { style: 'currency', currency: 'EUR' }) });
  const blocked = error === 'unavailable' || error === 'unverified';
  const submission: RideKilometerRequest | null =
    context !== 'recorded' && form && form.mode !== 'recorded' && readings.success && (form.mode === 'edit' || noDamage) && !blocked
      ? {
          context,
          mode: form.mode,
          previous: { startKm: form.startKm, endKm: form.endKm },
          readings: readings.data,
          noDamage,
        }
      : null;

  function changeOpen(next: boolean) {
    if (inFlight.current) return;
    if (next) {
      setForm(null);
      setStart('');
      setEnd('');
      setNoDamage(false);
      setError(null);
    }
    setOpen(next);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!submission || inFlight.current) return;
    inFlight.current = true;
    setSubmitting(true);
    setError(null);
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(submission),
        signal: AbortSignal.timeout(RESERVATION_TIMEOUT_MS + 5_000),
      });
      const result = await response.json();
      if (!response.ok || result.status !== 'saved') {
        setError(result.code === 'unavailable' || result.code === 'rejected' ? result.code : 'unverified');
        return;
      }
      setOpen(false);
      onSaved([t('saved'), distance, estimate].filter(Boolean).join(' · '));
    } catch {
      setError('unverified');
    } finally {
      inFlight.current = false;
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogTrigger asChild>
        <Button type="button" className="mt-3" size="sm" variant="outline">
          {t(recorded ? 'view' : 'enter')}
          <span className="sr-only"> — {carName}</span>
        </Button>
      </DialogTrigger>
      <DialogContent showCloseButton={false} className="ph-no-capture ph-mask max-h-[85dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t(recorded ? 'view' : 'enter')}</DialogTitle>
          <DialogDescription>
            <span className="block">{carName}</span>
            <span className="block">{dateRange}</span>
            {borrowerName && <span className="block">{borrowerName}</span>}
          </DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={submit}>
          {!form && !error && <p role="status">{t('loading')}</p>}
          {form && (
            <fieldset disabled={submitting || blocked} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block space-y-1 text-sm font-medium">
                  <span>{t('start')}</span>
                  <Input
                    type="number"
                    min={0}
                    step={1}
                    required
                    readOnly={recorded}
                    value={start}
                    onChange={(event) => setStart(event.target.value)}
                  />
                </label>
                <label className="block space-y-1 text-sm font-medium">
                  <span>{t('end')}</span>
                  <Input
                    type="number"
                    min={0}
                    step={1}
                    required
                    readOnly={recorded}
                    value={end}
                    onChange={(event) => setEnd(event.target.value)}
                  />
                </label>
              </div>
              {start && end && !readings.success && <p className="text-sm text-red-700">{t('invalidReadings')}</p>}
              {distance && (
                <div className="bg-muted space-y-1 rounded-lg px-3 py-2 text-sm" aria-live="polite">
                  <p>{distance}</p>
                  {estimate && <p className="font-semibold">{estimate}</p>}
                  {estimate && <p className="text-muted-foreground">{t('estimateBasis')}</p>}
                </div>
              )}
              {form.mode === 'new' && (
                <label className="flex items-start gap-2 text-sm">
                  <input type="checkbox" className="mt-0.5" checked={noDamage} onChange={(event) => setNoDamage(event.target.checked)} />
                  {t('noDamage')}
                </label>
              )}
            </fieldset>
          )}
          {error && (
            <p role="alert" className="text-sm text-red-700">
              {t(error)}
            </p>
          )}
          {!recorded && (
            <a href={`${DEGAPP_URL}trip/edit?id=${id}`} target="_blank" rel="noreferrer" className="text-sm font-medium underline">
              {t('openDegapp')}
            </a>
          )}
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline" disabled={submitting}>
                {t('close')}
              </Button>
            </DialogClose>
            {!recorded && (
              <Button type="submit" disabled={!submission || submitting}>
                {t(submitting ? 'saving' : 'save')}
              </Button>
            )}
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
