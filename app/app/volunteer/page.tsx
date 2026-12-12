'use client';

import { useTranslations } from 'next-intl';

import { PublicPage } from '@/app/components/public/public-shell';

export default function VolunteerPage() {
  const t = useTranslations('apps.volunteer');

  return (
    <PublicPage>
      <h1 className="text-[28px] leading-tight font-extrabold tracking-tight text-stone-900">{t('label')}</h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-stone-600">{t('subtitle')}</p>
    </PublicPage>
  );
}
