'use client';
import Link from 'next/link';
import { ExternalLink, Mail, Phone } from 'lucide-react';
import { CarThumbnail } from './car-thumbnail';
import { ReservationDialog } from './reservation-dialog';
import { ReservationDecisionDialog } from './reservation-decision-dialog';
import { RideKilometerDialog } from './ride-kilometer-dialog';
import { useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { capture } from '@/app/lib/posthog';
import { AnalyticsEvent } from '@/domain/analytics-event.model';
import {
  type AttentionRide,
  type IncomingRide,
  type RecordedRide,
  type UpcomingRide,
  attentionRideSchema,
  incomingRideSchema,
  recordedRideSchema,
  upcomingRideSchema,
} from '@/domain/ride.model';
import { cn } from '@/app/lib/utils';
import { DEGAPP_URL } from '@/app/degapp-connect/paths';
import { PLAY_TIME_ZONE } from '@/domain/play-connector.model';

const contactClass = cn(
  'ph-no-capture relative z-10 inline-flex size-10 items-center justify-center rounded-full text-muted-foreground',
  'hover:bg-secondary focus-visible:outline-2',
);

const statusBadges = {
  requested: { label: 'pending', color: 'bg-[var(--ui-warning-bg)] text-[var(--ui-warning-ink)]' },
  confirmed: { label: 'accepted', color: 'bg-[var(--ui-success-bg)] text-[var(--ui-success-ink)]' },
  awaitingDetails: { label: 'awaitingDetails', color: 'bg-[var(--ui-warning-bg)] text-[var(--ui-warning-ink)]' },
  detailsRejected: { label: 'detailsRejected', color: 'bg-[var(--ui-danger-bg)] text-[var(--ui-danger-ink)]' },
  readingsRecorded: { label: 'readingsRecorded', color: 'bg-[var(--ui-success-bg)] text-[var(--ui-success-ink)]' },
} as const;

function ReservationContacts({ ride }: { ride: UpcomingRide }) {
  const t = useTranslations('carSharingPage.reservations');
  const mailbox = ride.carName.trim().toLowerCase();
  const canEmail = /^[a-z0-9_-]+(?:\.[a-z0-9_-]+)*$/.test(mailbox) && mailbox.length <= 64;
  const phone = ride.details?.ownerPhone.replace(/[^+0-9]/g, '');
  const canCall = phone && /^\+?\d+$/.test(phone);
  if (!ride.details?.ownerName && !canCall && !canEmail) return null;
  return (
    <div className="text-muted-foreground mt-2 flex flex-wrap items-center gap-1 text-sm">
      {ride.details?.ownerName && (
        <span className="mr-1">
          <strong>{t('owner')}</strong> {ride.details.ownerName}
        </span>
      )}
      {canCall && (
        <a className={contactClass} href={`tel:${phone}`} title={t('callOwner')} aria-label={t('callOwner')}>
          <Phone className="size-4" aria-hidden="true" />
        </a>
      )}
      {canEmail && (
        <a
          className={contactClass}
          href={`mailto:${mailbox}@degage.be`}
          title={t('emailCar', { car: ride.carName })}
          aria-label={t('emailCar', { car: ride.carName })}
        >
          <Mail className="size-4" aria-hidden="true" />
        </a>
      )}
    </div>
  );
}

export function Reservations({
  view = 'upcoming',
  refreshKey = 0,
  onDecision,
  onKilometersSaved,
}: {
  view?: 'upcoming' | 'next' | 'attention' | 'owned-attention' | 'incoming' | 'recorded';
  refreshKey?: number;
  onDecision?: () => void;
  onKilometersSaved?: () => void;
}) {
  const t = useTranslations('carSharingPage.reservations');
  const booking = useTranslations('carSharingPage.booking');
  const decision = useTranslations('carSharingPage.decision');
  const locale = useLocale();
  const [rows, setRows] = useState<(UpcomingRide | AttentionRide | IncomingRide | RecordedRide)[] | null>(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [completed, setCompleted] = useState<string | null>(null);
  const nextOnly = view === 'next';
  const needsAttention = view === 'attention' || view === 'owned-attention';
  const incoming = view === 'incoming';
  const recorded = view === 'recorded';
  const sectionLabel = incoming ? 'incoming' : needsAttention ? 'attention' : recorded ? 'recorded' : 'upcoming';
  const emptyLabel = incoming ? 'incomingEmpty' : needsAttention ? 'attentionEmpty' : recorded ? 'recordedEmpty' : 'empty';
  useEffect(() => {
    if (!incoming) return;
    const refresh = () => setAttempt((number) => number + 1);
    window.addEventListener('focus', refresh);
    return () => window.removeEventListener('focus', refresh);
  }, [incoming]);
  useEffect(() => {
    const controller = new AbortController();
    async function read() {
      try {
        const query = new URLSearchParams();
        if (view !== 'upcoming') query.set('view', view);
        if (page > 1) query.set('page', String(page));
        const response = await fetch('/api/car-sharing/reservations' + (query.size ? `?${query}` : ''), {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error('Reservations unavailable');
        const { reservations, hasMore: more } = await response.json();
        if (!controller.signal.aborted) {
          const schema = incoming
            ? incomingRideSchema
            : needsAttention
              ? attentionRideSchema
              : recorded
                ? recordedRideSchema
                : upcomingRideSchema;
          setRows(schema.array().parse(reservations));
          setHasMore(Boolean(more));
          setFailed(false);
        }
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      }
    }
    void read();
    return () => controller.abort();
  }, [view, incoming, needsAttention, recorded, attempt, page, refreshKey]);
  function changePage(number: number) {
    setRows(null);
    setFailed(false);
    setPage(number);
  }
  function reservationCompleted(reservationPcId: number, message: string) {
    setCompleted(message);
    setRows((current) => current?.filter((ride) => ride.reservationPcId !== reservationPcId) ?? null);
    setPage(1);
    setAttempt((number) => number + 1);
  }
  if (failed)
    return (
      <p role="status" className="mt-4">
        {t('error')}{' '}
        <button
          className="underline"
          onClick={() => {
            setFailed(false);
            setAttempt(attempt + 1);
          }}
        >
          {t('retry')}
        </button>
      </p>
    );
  if (!rows)
    return (
      <p role="status" className="text-muted-foreground mt-4 text-sm">
        {t('loading')}
      </p>
    );
  if (!rows.length && nextOnly) return null;
  const dates = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short', timeZone: PLAY_TIME_ZONE });
  return (
    <div className="mt-5">
      {completed && (
        <p role="status" className="mb-3 text-sm text-[var(--ui-success-ink)]">
          {completed}
        </p>
      )}
      {!rows.length && page === 1 && <p>{t(emptyLabel)}</p>}
      <ul className={nextOnly ? 'grid gap-4' : 'grid gap-4 sm:grid-cols-2'}>
        {rows.map((row) => {
          const incomingRide = row.status === 'requested' && 'borrowerName' in row ? row : null;
          const upcoming = !('borrowerName' in row) && (row.status === 'requested' || row.status === 'confirmed') ? row : null;
          const canEnterKilometers = 'canEnterKilometers' in row && row.canEnterKilometers;
          const borrowerName = 'borrowerName' in row ? row.borrowerName : undefined;
          const badge = statusBadges[row.status];
          const dateRange = dates.formatRange(row.startsAt, row.endsAt);
          return (
            <li key={row.reservationPcId} className="border-border relative min-w-0 rounded-2xl border bg-white p-4">
              {nextOnly && <h2 className="mb-3 font-semibold">{t('next')}</h2>}
              <div className="flex items-start gap-3">
                {row.carPcId && <CarThumbnail pcId={row.carPcId} name={row.carName} />}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
                    <p className="text-foreground font-semibold break-words">
                      {nextOnly ? (
                        <Link
                          href="/app/car-sharing/reservations"
                          className="after:absolute after:inset-0 hover:underline focus-visible:after:outline-2"
                        >
                          {row.carName}
                          <span className="sr-only"> — {t('title')}</span>
                        </Link>
                      ) : (
                        row.carName
                      )}
                    </p>
                    <span className={cn('rounded-full px-2 py-0.5 text-xs font-medium', badge.color)}>{t(badge.label)}</span>
                  </div>
                  <p className="text-muted-foreground mt-1 text-sm">{dateRange}</p>
                  {borrowerName && <p className="ph-mask ph-no-capture text-muted-foreground mt-1 text-sm">{borrowerName}</p>}
                </div>
              </div>
              {(canEnterKilometers || recorded) && (
                <RideKilometerDialog
                  id={row.reservationPcId}
                  carName={row.carName}
                  dateRange={dateRange}
                  borrowerName={borrowerName}
                  context={recorded ? 'recorded' : view === 'owned-attention' ? 'owned' : 'borrowed'}
                  onSaved={(message) => {
                    reservationCompleted(row.reservationPcId, message);
                    onKilometersSaved?.();
                  }}
                />
              )}
              {needsAttention && !canEnterKilometers && (
                <a
                  href={`${DEGAPP_URL}trip/edit?id=${row.reservationPcId}`}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => capture(AnalyticsEvent.CAR_SHARING_RIDE_EDIT_CLICKED, { ride_status: row.status })}
                  onAuxClick={(event) => {
                    if (event.button === 1) capture(AnalyticsEvent.CAR_SHARING_RIDE_EDIT_CLICKED, { ride_status: row.status });
                  }}
                  className="ph-no-capture mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--public-brand)] underline"
                >
                  {t('editInDegapp')}
                  <span className="sr-only"> — {row.carName}</span>
                  <ExternalLink className="size-3.5" aria-hidden="true" />
                </a>
              )}
              {incomingRide && (
                <ReservationDecisionDialog
                  ride={incomingRide}
                  onComplete={(status) => {
                    reservationCompleted(row.reservationPcId, decision(status));
                    onDecision?.();
                  }}
                />
              )}
              {upcoming && <ReservationContacts ride={upcoming} />}
              {Boolean(upcoming?.details?.remarks.length) && (
                <div className="text-muted-foreground mt-3 text-sm">
                  <p className="font-semibold">{t('remarks')}</p>
                  <ul className="list-disc space-y-1 pl-5">
                    {upcoming?.details?.remarks.map((note, index) => (
                      <li className="break-words whitespace-pre-line" key={index}>
                        {note}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {upcoming?.details === null && <p className="text-muted-foreground mt-3 text-sm">{t('detailsUnavailable')}</p>}
              {!nextOnly && upcoming?.canCancel && row.startsAt > new Date() && (
                <ReservationDialog
                  carName={row.carName}
                  range={[row.startsAt, row.endsAt]}
                  reservationPcId={row.reservationPcId}
                  onComplete={() => reservationCompleted(row.reservationPcId, booking('cancelled'))}
                />
              )}
            </li>
          );
        })}
      </ul>
      {(page > 1 || hasMore) && (
        <nav aria-label={t(sectionLabel)} className="mt-4 flex gap-4">
          {page > 1 && (
            <button className="underline" onClick={() => changePage(page - 1)}>
              {t('previousPage')}
            </button>
          )}
          {hasMore && (
            <button className="underline" onClick={() => changePage(page + 1)}>
              {t('nextPage')}
            </button>
          )}
        </nav>
      )}
    </div>
  );
}
