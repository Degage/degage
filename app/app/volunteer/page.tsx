'use client';

import { useTranslations } from 'next-intl';

import { PublicPage } from '@/app/components/public/public-shell';

export default function VolunteerPage() {
  const t = useTranslations('apps.volunteer');

  return (
    <PublicPage>
      <h1 className="text-foreground text-[36px] leading-tight font-bold tracking-tight sm:text-[40px]">{t('label')}</h1>
      <p className="text-muted-foreground mt-2 max-w-2xl text-sm leading-relaxed">{t('subtitle')}</p>
    </PublicPage>
  );
}
