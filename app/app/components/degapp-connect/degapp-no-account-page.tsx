'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ExternalLink } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { DEGAPP_URL, degappConnectHref } from '@/app/degapp-connect/paths';
import { DegappConnectionVisual } from '@/app/components/degapp-connect/degapp-connect-page';
import { InlineCopy } from '@/app/components/inline-copy';
import { PublicPage } from '@/app/components/public/public-shell';
import { Button } from '@/app/components/ui/button';
import { playConnectorReturnPath } from '@/app/lib/play-connector-return-path';

export function DegappNoAccountPage() {
  const t = useTranslations('degappConnect.noAccountPage');
  const searchParams = useSearchParams();
  const returnPath = playConnectorReturnPath(searchParams.get('redirectTo'));

  return (
    <PublicPage narrow>
      <div className="mx-auto max-w-xl">
        <DegappConnectionVisual />
        <h1 className="text-foreground mt-8 text-center text-[28px] leading-tight font-bold tracking-tight">{t('title')}</h1>
        <p className="text-muted-foreground mt-4 text-center text-[15px] leading-relaxed">
          <InlineCopy>{t('intro')}</InlineCopy>
        </p>

        <ol className="border-border text-muted-foreground mt-8 space-y-3 rounded-xl border bg-white p-6 text-[15px] leading-relaxed">
          <li>1. {t('steps.signUp')}</li>
          <li>2. {t('steps.wait')}</li>
          <li>3. {t('steps.comeBack')}</li>
        </ol>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Button className="h-11 flex-1 rounded-lg bg-[var(--public-brand)] px-6 text-white hover:bg-[var(--public-brand-hover)]" asChild>
            <a href={DEGAPP_URL} target="_blank" rel="noopener noreferrer">
              {t('signUpCta')}
              <ExternalLink className="size-4" aria-hidden />
            </a>
          </Button>
          <Button variant="outline" className="border-border text-muted-foreground hover:bg-secondary h-11 flex-1 rounded-lg" asChild>
            <Link href={degappConnectHref(returnPath)}>{t('back')}</Link>
          </Button>
        </div>
      </div>
    </PublicPage>
  );
}
