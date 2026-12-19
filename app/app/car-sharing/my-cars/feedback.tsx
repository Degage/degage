'use client';

import { useTranslations } from 'next-intl';

import { Button } from '@/app/components/ui/button';

export function OwnedCarsFeedback({ message, retry }: { message: string; retry?: () => void }) {
  const t = useTranslations('carSharingPage.reservations');
  return (
    <div className="flex flex-wrap items-center gap-3 text-sm text-stone-700">
      <p role={retry ? 'alert' : 'status'}>{message}</p>
      {retry && (
        <Button variant="outline" onClick={retry}>
          {t('retry')}
        </Button>
      )}
    </div>
  );
}
