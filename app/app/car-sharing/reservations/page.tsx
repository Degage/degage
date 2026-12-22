'use client';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { CAR_SHARING_RESERVATIONS_PATH } from '../access';
import CarSharingGate from '../gate';
import { Reservations } from '../reservations';
import { CarSharingPageFrame } from '../car-sharing-page-frame';

export default function MyReservationsPage() {
  const t = useTranslations('carSharingPage');
  const [recordedRefresh, setRecordedRefresh] = useState(0);
  return (
    <CarSharingGate>
      <CarSharingPageFrame active={CAR_SHARING_RESERVATIONS_PATH}>
        <h1 className="text-foreground text-[28px] leading-tight font-bold tracking-tight">{t('reservations.title')}</h1>
        <section className="mt-6" aria-labelledby="reservations-attention">
          <h2 id="reservations-attention" className="text-xl font-bold">
            {t('reservations.attention')}
          </h2>
          <Reservations view="attention" onKilometersSaved={() => setRecordedRefresh((value) => value + 1)} />
        </section>
        <section className="mt-8" aria-labelledby="reservations-recorded">
          <h2 id="reservations-recorded" className="text-xl font-bold">
            {t('reservations.recorded')}
          </h2>
          <Reservations view="recorded" refreshKey={recordedRefresh} />
        </section>
        <section className="mt-8" aria-labelledby="reservations-upcoming">
          <h2 id="reservations-upcoming" className="text-xl font-bold">
            {t('reservations.upcoming')}
          </h2>
          <Reservations />
        </section>
      </CarSharingPageFrame>
    </CarSharingGate>
  );
}
