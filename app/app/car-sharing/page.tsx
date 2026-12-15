'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { PublicPage } from '@/app/components/public/public-shell';
import { CarSharingSearchForm } from './search-form';
import CarSharingGate from './gate';
import { Reservations } from './reservations';
export function CarSharingContent() {
  const t = useTranslations('carSharingPage');
  const [refreshKey, setRefreshKey] = useState(0);

  return (
    <PublicPage narrow>
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h1 className="text-foreground text-[28px] leading-tight font-bold tracking-tight">{t('title')}</h1>
        <Link className="font-semibold text-[var(--public-brand)] underline" href="/app/car-sharing/reservations">
          {t('reservations.title')}
        </Link>
      </div>
      <p className="text-muted-foreground mt-4 max-w-2xl text-[15px] leading-relaxed">{t('intro')}</p>
      <Reservations view="next" refreshKey={refreshKey} />
      <CarSharingSearchForm onBooked={() => setRefreshKey((key) => key + 1)} />
    </PublicPage>
  );
}

export default function CarSharingPage() {
  return (
    <CarSharingGate>
      <CarSharingContent />
    </CarSharingGate>
  );
}
