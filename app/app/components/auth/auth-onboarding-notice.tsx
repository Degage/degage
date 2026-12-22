'use client';

import { Info } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { DEGAPP_URL } from '@/app/degapp-connect/paths';

export function AuthOnboardingNotice() {
  const t = useTranslations('auth');

  return (
    <div
      className="flex w-full gap-3 bg-[var(--ui-info-bg)] px-5 py-4 text-[15px] text-[var(--ui-info-ink)] max-sm:rounded-xl sm:px-8 sm:py-5"
      role="note"
    >
      <Info className="mt-0.5 size-5 shrink-0" strokeWidth={2} aria-hidden />
      <div>
        <p className="font-bold">{t('onboardingNoticeTitle')}</p>
        <p className="mt-1 leading-relaxed">
          {t.rich('onboardingNoticeBody', {
            degapp: (chunks) => (
              <a
                href={DEGAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-[var(--ui-info-ink)] underline underline-offset-2"
              >
                {chunks}
              </a>
            ),
          })}
        </p>
      </div>
    </div>
  );
}
