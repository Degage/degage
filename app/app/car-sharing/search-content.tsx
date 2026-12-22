'use client';
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { CarSharingSearchForm } from './search-form';
import { Reservations } from './reservations';
import { CAR_SHARING_SEARCH_PATH } from './access';
import { CarSharingPageFrame } from './car-sharing-page-frame';
export function CarSharingContent() {
  const t = useTranslations('carSharingPage');
  const [refreshKey, setRefreshKey] = useState(0);

  return (
    <CarSharingPageFrame active={CAR_SHARING_SEARCH_PATH}>
      <h1 className="text-foreground text-[28px] leading-tight font-bold tracking-tight">{t('title')}</h1>
      <p className="text-muted-foreground mt-4 max-w-2xl text-[15px] leading-relaxed">{t('intro')}</p>
      <Reservations view="next" refreshKey={refreshKey} />
      <CarSharingSearchForm onBooked={() => setRefreshKey((key) => key + 1)} />
    </CarSharingPageFrame>
  );
}
