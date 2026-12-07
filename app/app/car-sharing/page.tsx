'use client';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { PublicPage } from '@/app/components/public/public-shell';
import { CarSharingSearchForm } from './search-form';
import CarSharingGate from './gate';
import { Reservations } from './reservations';
export function CarSharingContent() {
  const t = useTranslations('carSharingPage');

  return (
    <PublicPage narrow>
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h1 className="text-[28px] leading-tight font-extrabold tracking-tight text-stone-900">{t('title')}</h1>
        <Link className="font-semibold text-[var(--public-brand)] underline" href="/app/car-sharing/reservations">
          {t('reservations.title')}
        </Link>
      </div>
      <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-stone-600">{t('intro')}</p>
      <Reservations nextOnly />
      <CarSharingSearchForm />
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
