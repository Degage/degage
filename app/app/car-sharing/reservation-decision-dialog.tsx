'use client';

import { type FormEvent, useRef, useState } from 'react';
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
import { PLAY_TIME_ZONE } from '@/domain/play-connector.model';
import { type IncomingRide, RESERVATION_TIMEOUT_MS, reservationDeclineReasons } from '@/domain/ride.model';

type Decision = 'accepted' | 'declined';
type DecisionError = 'alreadyApplied' | 'failed' | 'unavailable' | 'unverified' | 'rejected';

export function ReservationDecisionDialog({ ride, onComplete }: { ride: IncomingRide; onComplete: (decision: Decision) => void }) {
  const t = useTranslations('carSharingPage.decision');
  const booking = useTranslations('carSharingPage.booking');
  const locale = useLocale();
  const dates = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short', timeZone: PLAY_TIME_ZONE });
  const [open, setOpen] = useState(false);
  const [decision, setDecision] = useState<Decision | ''>('');
  const [reason, setReason] = useState('');
  const [remarks, setRemarks] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<DecisionError | null>(null);
  const inFlight = useRef(false);

  const decline = decision === 'declined';
  const remarksRequired = decline && reason === 'OWNER_REFUSED_OTHER';
  const valid = decision !== '' && (!decline || (reason && (!remarksRequired || remarks.trim())));
  const needsRefresh = error === 'unverified' || error === 'unavailable' || error === 'alreadyApplied';

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current || !valid || needsRefresh) return;
    inFlight.current = true;
    setSubmitting(true);
    setError(null);
    const body = { reservationPcId: ride.reservationPcId, decision, remarks, ...(decline && { reason }) };
    try {
      const response = await fetch('/api/car-sharing/reservations', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(RESERVATION_TIMEOUT_MS + 5_000),
      });
      const result = await response.json();
      if (!response.ok) {
        setError(result.code === 'unavailable' || result.code === 'unverified' || result.code === 'rejected' ? result.code : 'failed');
        return;
      }
      if (result.status !== decision) {
        setError('unverified');
        return;
      }
      if (result.alreadyApplied) {
        setError('alreadyApplied');
        return;
      }
      setOpen(false);
      onComplete(decision);
    } catch {
      setError('unverified');
    } finally {
      inFlight.current = false;
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !inFlight.current && setOpen(next)}>
      <DialogTrigger asChild>
        <Button type="button" className="mt-3" size="sm" variant="outline">
          {t('review')}
          <span className="sr-only"> — {ride.carName}</span>
        </Button>
      </DialogTrigger>
      <DialogContent showCloseButton={false} className="ph-no-capture max-h-[85dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t('title', { car: ride.carName })}</DialogTitle>
          <DialogDescription>
            {dates.formatRange(ride.startsAt, ride.endsAt)}
            {ride.borrowerName && <span className="ph-mask block">{ride.borrowerName}</span>}
          </DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={submit}>
          <fieldset className="space-y-3" disabled={submitting || needsRefresh}>
            <legend className="text-sm font-medium">{t('decision')}</legend>
            <div className="flex flex-wrap gap-4">
              <label className="flex items-center gap-2 text-sm">
                <input type="radio" name="decision" checked={decision === 'accepted'} onChange={() => setDecision('accepted')} />
                {t('accept')}
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input type="radio" name="decision" checked={decline} onChange={() => setDecision('declined')} />
                {t('decline')}
              </label>
            </div>
            {decline && (
              <label className="block space-y-1 text-sm font-medium">
                <span>{t('reason')}</span>
                <select
                  className="border-input bg-background block w-full rounded-md border px-3 py-2"
                  required
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                >
                  <option value="" disabled>
                    {booking('chooseReason')}
                  </option>
                  {reservationDeclineReasons.map((value) => (
                    <option key={value} value={value}>
                      {t(`reasons.${value}`)}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label className="block space-y-1 text-sm font-medium">
              <span>{remarksRequired ? booking('explanation') : t('optionalMessage')}</span>
              <Textarea className="ph-mask" value={remarks} onChange={(event) => setRemarks(event.target.value)} required={remarksRequired} />
            </label>
          </fieldset>
          {error && (
            <div role="alert" className={error === 'alreadyApplied' ? 'space-y-1 text-sm' : 'space-y-1 text-sm text-red-700'}>
              <p>{error === 'unavailable' || error === 'alreadyApplied' ? t(error) : booking(error)}</p>
              {needsRefresh && (
                <button type="button" className="font-medium underline" onClick={() => window.location.reload()}>
                  {t('refreshRequests')}
                </button>
              )}
            </div>
          )}
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline" disabled={submitting}>
                {booking('close')}
              </Button>
            </DialogClose>
            <Button type="submit" variant={decline ? 'destructive' : 'default'} disabled={submitting || needsRefresh || !valid}>
              {submitting ? booking('submitting') : t(decline ? 'confirmDecline' : 'confirmAccept')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
