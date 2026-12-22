'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ExternalLink } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { DEGAPP_URL, degappConnectHref } from '@/app/degapp-connect/paths';
import { InlineCopy } from '@/app/components/inline-copy';
import { PublicPage } from '@/app/components/public/public-shell';
import { playConnectorReturnPath } from '@/app/lib/play-connector-return-path';

const STEPS = ['signUp', 'wait', 'comeBack'] as const;
const stepNumberClassName =
  'flex size-7 shrink-0 items-center justify-center rounded-full bg-[var(--ui-band)] text-sm font-bold text-[var(--ui-ink)]';

export function DegappNoAccountPage() {
  const t = useTranslations('degappConnect.noAccountPage');
  const searchParams = useSearchParams();
  const returnPath = playConnectorReturnPath(searchParams.get('redirectTo'));

  return (
    <PublicPage>
      <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,440px)] lg:gap-16">
        <div className="max-w-xl lg:pt-4">
          <h1 className="ui-display text-[32px] leading-tight font-bold sm:text-[40px]">{t('title')}</h1>
          <p className="mt-4 text-lg leading-relaxed text-[var(--ui-ink)]">
            <InlineCopy>{t('intro')}</InlineCopy>
          </p>
        </div>

        <div className="ui-panel p-7 sm:p-8">
          <h2 className="ui-display text-[22px] leading-tight font-bold">{t('stepsTitle')}</h2>
          <ol className="mt-5 space-y-4">
            {STEPS.map((step, index) => (
              <li key={step} className="flex items-start gap-3 text-base leading-relaxed text-[var(--ui-ink)]">
                <span className={stepNumberClassName} aria-hidden>
                  {index + 1}
                </span>
                <span className="pt-0.5">{t(`steps.${step}`)}</span>
              </li>
            ))}
          </ol>

          <a href={DEGAPP_URL} target="_blank" rel="noopener noreferrer" className="ui-btn ui-btn-primary mt-7 w-full">
            {t('signUpCta')}
            <ExternalLink className="size-4" aria-hidden />
          </a>

          <p className="mt-6 border-t border-[var(--ui-hairline)] pt-5 text-[15px] text-[var(--ui-ink-muted)]">
            {t('backPrompt')}{' '}
            <Link href={degappConnectHref(returnPath)} className="ui-link font-semibold">
              {t('backLink')}
            </Link>
          </p>
        </div>
      </div>
    </PublicPage>
  );
}
