'use client';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { PublicPage } from '@/app/components/public/public-shell';
import CarSharingGate from '../gate';
import { Reservations } from '../reservations';

export default function MyReservationsPage() {
  const t = useTranslations('carSharingPage');
  return (
    <CarSharingGate>
      <PublicPage narrow>
        <Link href="/app/car-sharing" className="text-sm font-semibold text-[var(--public-brand)] underline">
          {t('title')}
        </Link>
        <h1 className="mt-4 text-[28px] font-extrabold">{t('reservations.title')}</h1>
        <section className="mt-6" aria-labelledby="reservations-attention">
          <h2 id="reservations-attention" className="text-xl font-bold">
            {t('reservations.attention')}
          </h2>
          <Reservations view="attention" />
        </section>
        <section className="mt-8" aria-labelledby="reservations-upcoming">
          <h2 id="reservations-upcoming" className="text-xl font-bold">
            {t('reservations.upcoming')}
          </h2>
          <Reservations />
        </section>
      </PublicPage>
    </CarSharingGate>
  );
}
