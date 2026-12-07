'use client';
import Link from 'next/link';
import { Mail, Phone } from 'lucide-react';
import { CarThumbnail } from './car-thumbnail';
import { ReservationDialog } from './reservation-dialog';
import { useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { type UpcomingRide, upcomingRideSchema } from '@/domain/ride.model';
import { cn } from '@/app/lib/utils';
import { PLAY_TIME_ZONE } from '@/domain/play-connector.model';

const contactClass = cn(
  'ph-no-capture relative z-10 inline-flex size-10 items-center justify-center rounded-full text-stone-600',
  'hover:bg-stone-100 focus-visible:outline-2',
);

function ReservationContacts({ ride }: { ride: UpcomingRide }) {
  const t = useTranslations('carSharingPage.reservations');
  const mailbox = ride.carName.trim().toLowerCase();
  const canEmail = /^[a-z0-9_-]+(?:\.[a-z0-9_-]+)*$/.test(mailbox) && mailbox.length <= 64;
  const phone = ride.details?.ownerPhone.replace(/[^+0-9]/g, '');
  const canCall = phone && /^\+?\d+$/.test(phone);
  if (!ride.details?.ownerName && !canCall && !canEmail) return null;
  return (
    <div className="mt-2 flex flex-wrap items-center gap-1 text-sm text-stone-700">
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

export function Reservations({ nextOnly = false, refreshKey = 0 }: { nextOnly?: boolean; refreshKey?: number }) {
  const t = useTranslations('carSharingPage.reservations');
  const booking = useTranslations('carSharingPage.booking');
  const locale = useLocale();
  const [rows, setRows] = useState<UpcomingRide[] | null>(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [cancelled, setCancelled] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    async function read() {
      try {
        const response = await fetch('/api/car-sharing/reservations' + (nextOnly ? '?view=next' : page > 1 ? `?page=${page}` : ''), {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error('Reservations unavailable');
        const { reservations, hasMore: more } = await response.json();
        if (!controller.signal.aborted) {
          setRows(upcomingRideSchema.array().parse(reservations));
          setHasMore(Boolean(more));
          setFailed(false);
        }
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      }
    }
    void read();
    return () => controller.abort();
  }, [nextOnly, attempt, page, refreshKey]);
  function changePage(number: number) {
    setRows(null);
    setFailed(false);
    setPage(number);
  }
  function cancellationCompleted(reservationPcId: number) {
    setCancelled(true);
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
      <p role="status" className="mt-4 text-sm text-stone-600">
        {t('loading')}
      </p>
    );
  if (!rows.length && nextOnly) return null;
  const dates = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short', timeZone: PLAY_TIME_ZONE });
  return (
    <section className="mt-5">
      {cancelled && (
        <p role="status" className="mb-3 text-sm text-green-800">
          {booking('cancelled')}
        </p>
      )}
      {!rows.length && page === 1 && <p>{t('empty')}</p>}
      <ul className={nextOnly ? 'grid gap-4' : 'grid gap-4 sm:grid-cols-2'}>
        {rows.map((row) => (
          <li key={row.reservationPcId} className="relative min-w-0 rounded-2xl border border-stone-200 bg-white p-4">
            {nextOnly && <h2 className="mb-3 font-semibold">{t('next')}</h2>}
            <div className="flex items-start gap-3">
              {row.carPcId && <CarThumbnail pcId={row.carPcId} name={row.carName} />}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
                  <p className="font-semibold break-words text-stone-900">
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
                  <span
                    className={cn(
                      'rounded-full px-2 py-0.5 text-xs font-medium',
                      row.status === 'requested' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-50 text-emerald-700',
                    )}
                  >
                    {t(row.status === 'requested' ? 'pending' : 'accepted')}
                  </span>
                </div>
                <p className="mt-1 text-sm text-stone-600">{dates.formatRange(row.startsAt, row.endsAt)}</p>
              </div>
            </div>
            <ReservationContacts ride={row} />
            {Boolean(row.details?.remarks.length) && (
              <div className="mt-3 text-sm text-stone-700">
                <p className="font-semibold">{t('remarks')}</p>
                <ul className="list-disc space-y-1 pl-5">
                  {row.details?.remarks.map((note, index) => (
                    <li className="break-words whitespace-pre-line" key={index}>
                      {note}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {row.details === null && <p className="mt-3 text-sm text-stone-600">{t('detailsUnavailable')}</p>}
            {!nextOnly && row.canCancel && row.startsAt > new Date() && (
              <ReservationDialog
                carName={row.carName}
                range={[row.startsAt, row.endsAt]}
                reservationPcId={row.reservationPcId}
                onComplete={() => cancellationCompleted(row.reservationPcId)}
              />
            )}
          </li>
        ))}
      </ul>
      {(page > 1 || hasMore) && (
        <nav aria-label={t('title')} className="mt-4 flex gap-4">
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
    </section>
  );
}
