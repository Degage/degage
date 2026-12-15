'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { CheckCircle2, Link2 } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { degappNoAccountHref } from '@/app/degapp-connect/paths';
import { PlayConnectorLinkForm } from '@/app/components/account/play-connector-link-form';
import { InlineCopy } from '@/app/components/inline-copy';
import { PublicPage } from '@/app/components/public/public-shell';
import { Button } from '@/app/components/ui/button';
import { playConnectorReturnPath } from '@/app/lib/play-connector-return-path';
import { usePlayConnectorStatus } from '@/app/lib/use-play-connector-status';

const primaryButtonClassName = 'h-11 rounded-lg bg-[var(--public-brand)] px-6 text-white hover:bg-[var(--public-brand-hover)]';
const outlineButtonClassName = 'h-11 rounded-lg border-border text-muted-foreground hover:bg-secondary';
const appTileClassName =
  'flex h-16 min-w-28 items-center justify-center rounded-xl border border-border bg-white px-4 text-base font-bold text-foreground';

export function DegappConnectionVisual() {
  const t = useTranslations('degappConnect');

  return (
    <div className="flex items-center justify-center gap-3 sm:gap-5" aria-hidden>
      <span className={appTileClassName}>{t('degappLabel')}</span>
      <span className="flex size-11 items-center justify-center rounded-full bg-[var(--public-icon-bg)] text-[var(--public-accent-strong)]">
        <Link2 className="size-5" />
      </span>
      <span className={appTileClassName}>{t('thisAppLabel')}</span>
    </div>
  );
}

export function DegappConnectPage() {
  const t = useTranslations('degappConnect');
  const searchParams = useSearchParams();
  const returnPath = playConnectorReturnPath(searchParams.get('redirectTo'));
  const { state, status, setStatus } = usePlayConnectorStatus();
  const continueHref = returnPath ?? '/app/dashboard';

  return (
    <PublicPage narrow>
      <div className="mx-auto max-w-xl">
        <DegappConnectionVisual />
        <h1 className="text-foreground mt-8 text-center text-[28px] leading-tight font-bold tracking-tight">{t('title')}</h1>
        <p className="text-muted-foreground mt-4 text-center text-[15px] leading-relaxed">
          <InlineCopy>{t('intro')}</InlineCopy>
        </p>
        <ul className="text-muted-foreground mt-6 space-y-2 text-[15px] leading-relaxed">
          <li>• {t('benefits.signIn')}</li>
          <li>• {t('benefits.data')}</li>
          <li>• {t('benefits.secure')}</li>
        </ul>

        <div className="border-border mt-8 rounded-xl border bg-white p-6">
          {state === 'loading' ? <div className="bg-secondary h-40 animate-pulse rounded-lg" /> : null}

          {state === 'error' ? <p className="text-muted-foreground text-[15px]">{t('loadError')}</p> : null}

          {state === 'ready' && status.status === 'success' ? (
            <div className="flex flex-col items-center gap-4 text-center">
              <CheckCircle2 className="size-10 text-[var(--public-accent-strong)]" aria-hidden />
              <p className="text-muted-foreground text-[15px]">{t('connectedAs', { email: status.email ?? '' })}</p>
              <Button className={primaryButtonClassName} asChild>
                <Link href={continueHref}>{t('continue')}</Link>
              </Button>
            </div>
          ) : null}

          {state === 'ready' && status.status !== 'success' ? (
            <div className="space-y-4">
              <h2 className="text-foreground text-lg font-bold">{t('formTitle')}</h2>
              <p className="text-muted-foreground text-[15px] leading-relaxed">
                <InlineCopy>{status.status === 'failing' ? t('failingDescription') : t('formDescription')}</InlineCopy>
              </p>
              <PlayConnectorLinkForm
                initialEmail={status.email}
                returnPath={returnPath}
                onLinked={setStatus}
                submitSize="default"
                submitClassName={`w-full ${primaryButtonClassName}`}
              />
              <Button variant="outline" className={`w-full ${outlineButtonClassName}`} asChild>
                <Link href={degappNoAccountHref(returnPath)}>{t('noAccount')}</Link>
              </Button>
            </div>
          ) : null}
        </div>
      </div>
    </PublicPage>
  );
}
