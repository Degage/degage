'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { CalendarCheck, CheckCircle2, ShieldCheck, UserRoundCheck } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { degappNoAccountHref } from '@/app/degapp-connect/paths';
import { PlayConnectorLinkForm } from '@/app/components/account/play-connector-link-form';
import { InlineCopy } from '@/app/components/inline-copy';
import { PublicPage } from '@/app/components/public/public-shell';
import { playConnectorReturnPath } from '@/app/lib/play-connector-return-path';
import { usePlayConnectorStatus } from '@/app/lib/use-play-connector-status';

const BENEFITS = [
  { key: 'recognized', icon: UserRoundCheck },
  { key: 'infoSessions', icon: CalendarCheck },
  { key: 'secure', icon: ShieldCheck },
] as const;

export function DegappConnectPage() {
  const t = useTranslations('degappConnect');
  const searchParams = useSearchParams();
  const returnPath = playConnectorReturnPath(searchParams.get('redirectTo'));
  const { state, status, setStatus } = usePlayConnectorStatus();
  const continueHref = returnPath ?? '/app/dashboard';

  return (
    <PublicPage>
      <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,440px)] lg:gap-16">
        <div className="max-w-xl lg:pt-4">
          <h1 className="ui-display text-[32px] leading-tight font-bold sm:text-[40px]">{t('title')}</h1>
          <p className="mt-4 text-lg leading-relaxed text-[var(--ui-ink)]">
            <InlineCopy>{t('intro')}</InlineCopy>
          </p>
          <ul className="mt-8 space-y-6">
            {BENEFITS.map(({ key, icon: Icon }) => (
              <li key={key} className="flex gap-4">
                <Icon className="mt-0.5 size-6 shrink-0 text-[var(--ui-primary)]" strokeWidth={2} aria-hidden />
                <div>
                  <p className="font-bold text-[var(--ui-ink)]">{t(`benefits.${key}.title`)}</p>
                  <p className="mt-1 text-[15px] leading-relaxed text-[var(--ui-ink-muted)]">{t(`benefits.${key}.description`)}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="ui-panel p-7 sm:p-8">
          {state === 'loading' ? <div className="h-56 animate-pulse rounded-[10px] bg-[var(--ui-band)]" /> : null}

          {state === 'error' ? <p className="text-[15px] text-[var(--ui-ink-muted)]">{t('loadError')}</p> : null}

          {state === 'ready' && status.status === 'success' ? (
            <div className="flex flex-col items-center gap-4 py-4 text-center">
              <CheckCircle2 className="size-10 text-[var(--ui-primary)]" aria-hidden />
              <p className="text-[15px] text-[var(--ui-ink-muted)]">{t('connectedAs', { email: status.email ?? '' })}</p>
              <Link href={continueHref} className="ui-btn ui-btn-primary">
                {t('continue')}
              </Link>
            </div>
          ) : null}

          {state === 'ready' && status.status !== 'success' ? (
            <div>
              <h2 className="ui-display text-[22px] leading-tight font-bold">{t('formTitle')}</h2>
              <p className="mt-2 mb-6 text-[15px] leading-relaxed text-[var(--ui-ink-muted)]">
                <InlineCopy>{status.status === 'failing' ? t('failingDescription') : t('formDescription')}</InlineCopy>
              </p>
              <PlayConnectorLinkForm
                initialEmail={status.email}
                returnPath={returnPath}
                onLinked={setStatus}
                submitSize="lg"
                submitClassName="w-full"
              />
              <p className="mt-6 border-t border-[var(--ui-hairline)] pt-5 text-[15px] text-[var(--ui-ink-muted)]">
                {t('noAccount')}{' '}
                <Link href={degappNoAccountHref(returnPath)} className="ui-link font-semibold">
                  {t('noAccountLink')}
                </Link>
              </p>
            </div>
          ) : null}
        </div>
      </div>
    </PublicPage>
  );
}
