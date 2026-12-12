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
        <Reservations />
      </PublicPage>
    </CarSharingGate>
  );
}
