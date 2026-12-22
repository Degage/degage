'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';

import { CAR_SHARING_MY_CARS_PATH, CAR_SHARING_SEARCH_PATH } from './access';
import CarSharingGate from './gate';
import { OwnedCarsFeedback } from './my-cars/feedback';
import { loadOwnedCars } from './my-cars/load-owned-cars';
import { CarSharingContent } from './search-content';

function CarSharingLanding() {
  const router = useRouter();
  const t = useTranslations('carSharingPage.myCars');
  const [state, setState] = useState<'loading' | 'owner' | 'borrower' | 'error'>('loading');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    void loadOwnedCars(controller.signal).then(
      (cars) => {
        if (!controller.signal.aborted) setState(cars.length > 0 ? 'owner' : 'borrower');
      },
      () => {
        if (!controller.signal.aborted) setState('error');
      },
    );
    return () => controller.abort();
  }, [attempt]);

  useEffect(() => {
    if (state === 'owner') router.replace(CAR_SHARING_MY_CARS_PATH);
  }, [router, state]);

  if (state === 'borrower') return <CarSharingContent />;
  return (
    <div className="mx-auto max-w-xl px-4 py-10">
      <OwnedCarsFeedback
        message={state === 'error' ? t('loadError') : t('loading')}
        retry={
          state === 'error'
            ? () => {
                setState('loading');
                setAttempt((value) => value + 1);
              }
            : undefined
        }
      />
      {state === 'error' && (
        <Link className="mt-4 inline-block font-semibold text-[var(--public-brand)] underline" href={CAR_SHARING_SEARCH_PATH}>
          {t('search')}
        </Link>
      )}
    </div>
  );
}

export default function CarSharingPage() {
  return (
    <CarSharingGate>
      <CarSharingLanding />
    </CarSharingGate>
  );
}
