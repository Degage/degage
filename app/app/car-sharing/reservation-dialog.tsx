'use client';

import { type FormEvent, useRef, useState } from 'react';
import Link from 'next/link';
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
import { Textarea } from '@/app/components/ui/textarea';
import { capture } from '@/app/lib/posthog';
import { AnalyticsEvent } from '@/domain/analytics-event.model';
import { PLAY_TIME_ZONE } from '@/domain/play-connector.model';
import { RESERVATION_TIMEOUT_MS, cancellationReasons } from '@/domain/ride.model';

type Props = {
  carName: string;
  range: [Date, Date];
  onComplete: () => void;
} & ({ booking: { carPcId: number; from: string; until: string; searchId?: string } } | { reservationPcId: number });

export function ReservationDialog(props: Props) {
  const t = useTranslations('carSharingPage.booking');
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState<'failed' | 'unavailable' | 'unverified' | 'rejected' | null>(null);
  const inFlight = useRef(false);
  const booking = 'booking' in props;
  const dates = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short', timeZone: PLAY_TIME_ZONE });

  function changeOpen(nextOpen: boolean) {
    if (inFlight.current) return;
    setOpen(nextOpen);
    if (nextOpen && booking) {
      capture(AnalyticsEvent.CAR_SHARING_BOOKING_OPENED, { search_id: props.booking.searchId ?? null });
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current || error === 'unverified') return;
    inFlight.current = true;
    setSubmitting(true);
    setError(null);
    try {
      const body = booking ? { ...props.booking, message: note } : { reservationPcId: props.reservationPcId, reason, remarks: note };
      const response = await fetch('/api/car-sharing/reservations', {
        method: booking ? 'POST' : 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(RESERVATION_TIMEOUT_MS + 5_000),
      });
      const result = await response.json();
      if (!response.ok) {
        setError(result.code === 'unavailable' || result.code === 'unverified' || result.code === 'rejected' ? result.code : 'failed');
        return;
      }

      if (booking ? result.status !== 'requested' && result.status !== 'confirmed' : result.status !== 'cancelled') {
        setError('unverified');
        return;
      }
      props.onComplete();
      setOpen(false);
      setNote('');
      setReason('');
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
          {t(booking ? 'request' : 'cancel')}
          <span className="sr-only"> — {props.carName}</span>
        </Button>
      </DialogTrigger>
      <DialogContent showCloseButton={false} className="ph-no-capture max-h-[85dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t(booking ? 'requestCar' : 'cancelCar', { car: props.carName })}</DialogTitle>
          <DialogDescription>{dates.formatRange(...props.range)}</DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={submit}>
          {!booking && (
            <label className="block space-y-1 text-sm font-medium">
              <span>{t('reason')}</span>
              <select
                className="border-input bg-background block w-full rounded-md border px-3 py-2"
                required
                value={reason}
                onChange={(event) => setReason(event.target.value)}
              >
                <option value="" disabled>
                  {t('chooseReason')}
                </option>
                {cancellationReasons.map((value) => (
                  <option key={value} value={value}>
                    {t(`reasons.${value}`)}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label className="block space-y-1 text-sm font-medium">
            <span>{t(booking ? 'message' : reason === 'OTHER' ? 'explanation' : 'optionalRemarks')}</span>
            <Textarea value={note} onChange={(event) => setNote(event.target.value)} required={booking || reason === 'OTHER'} />
          </label>
          {error && (
            <div role="alert" className="text-destructive space-y-1 text-sm">
              <p>{t(error === 'unavailable' ? (booking ? 'requestUnavailable' : 'cancelUnavailable') : error)}</p>
              {error === 'unverified' &&
                (booking ? (
                  <Link href="/app/car-sharing/reservations" className="font-medium underline">
                    {t('checkReservations')}
                  </Link>
                ) : (
                  <button type="button" className="font-medium underline" onClick={() => window.location.reload()}>
                    {t('refreshReservations')}
                  </button>
                ))}
            </div>
          )}
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline" disabled={submitting}>
                {t('close')}
              </Button>
            </DialogClose>
            <Button
              type="submit"
              variant={booking ? 'default' : 'destructive'}
              disabled={submitting || error === 'unverified' || (booking || reason === 'OTHER' ? !note.trim() : !reason)}
            >
              {t(submitting ? 'submitting' : booking ? 'send' : 'confirmCancel')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
