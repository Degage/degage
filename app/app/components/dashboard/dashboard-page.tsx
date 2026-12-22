'use client';

import Link from 'next/link';
import { ExternalLink } from 'lucide-react';
import { useTranslations } from 'next-intl';

import {
  CAR_SHARING_DASHBOARD_PATH,
  CAR_SHARING_PATH,
  type CarSharingConnection,
  carSharingConnectHref,
  carSharingConnectionFromStatus,
} from '@/app/car-sharing/access';
import { DEGAPP_URL, degappConnectHref } from '@/app/degapp-connect/paths';
import { InfosessionsCard } from '@/app/components/dashboard/infosessions-card';
import { OnboardingContinueBlock, useOngoingOnboarding } from '@/app/components/dashboard/onboarding-continue';
import { InlineCopy } from '@/app/components/inline-copy';
import { UserInitialsAvatar } from '@/app/components/user-initials-avatar';
import { PublicPage } from '@/app/components/public/public-shell';
import { useCarSharingEnabled } from '@/app/lib/use-car-sharing-enabled';
import { useFeatureFlag } from '@/app/lib/use-feature-flag';
import { NATIVE_INFOSESSIONS_FEATURE_FLAG } from '@/domain/feature-flag.model';
import { usePlayConnectorStatus } from '@/app/lib/use-play-connector-status';

type DashboardPageProps = {
  name: string;
};

const tileClassName = 'ui-panel flex h-full flex-col p-6 sm:p-7';
const tileTitleClassName = 'ui-display text-[22px] leading-tight font-bold';
const tileBodyClassName = 'mt-2 flex-1 text-base leading-relaxed text-[var(--ui-ink-muted)]';

function PlayConnectNudge() {
  const t = useTranslations('dashboard');

  return (
    <section className="rounded-[16px] bg-[var(--ui-butter)]">
      <div className="max-w-3xl px-6 py-8 sm:px-10 sm:py-10">
        <p className="text-[15px] font-bold text-[var(--ui-ink)]">{t('nextStep')}</p>
        <h2 className="ui-display mt-2 text-[30px] leading-tight font-bold sm:text-[36px]">{t('playNudge.title')}</h2>
        <p className="mt-3 max-w-2xl text-lg leading-relaxed text-[var(--ui-ink)]">
          <InlineCopy>{t('playNudge.description')}</InlineCopy>
        </p>
        <Link href={degappConnectHref(CAR_SHARING_DASHBOARD_PATH)} className="ui-btn ui-btn-primary mt-7">
          {t('playNudge.cta')}
        </Link>
      </div>
    </section>
  );
}

function DegappLegacyBlock() {
  const t = useTranslations('dashboard.degappLegacy');

  return (
    <section className="ui-panel grid gap-6 p-6 sm:p-8 md:grid-cols-[1.2fr_1fr] md:gap-10">
      <div>
        <h2 className="ui-display text-[26px] leading-tight font-bold">{t('title')}</h2>
        <p className="mt-3 text-base leading-relaxed text-[var(--ui-ink)]">
          <InlineCopy>{t('description')}</InlineCopy>
        </p>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-base leading-relaxed text-[var(--ui-ink)] marker:text-[var(--ui-primary)]">
          <li>{t('canDo.simulation')}</li>
          <li>{t('canDo.onboarding')}</li>
          <li>{t('canDo.help')}</li>
        </ul>
      </div>
      <div className="flex flex-col justify-between gap-6 md:border-l md:border-[var(--ui-border)] md:pl-10">
        <p className="text-base leading-relaxed text-[var(--ui-ink-muted)]">
          <InlineCopy>{t('elsewhere')}</InlineCopy>
        </p>
        <a href={DEGAPP_URL} target="_blank" rel="noopener noreferrer" className="ui-btn ui-btn-secondary self-start">
          {t('cta')}
          <ExternalLink className="size-4" strokeWidth={2} aria-hidden />
        </a>
      </div>
    </section>
  );
}

function CarSharingDashboardCard({ connection }: { connection: CarSharingConnection | null }) {
  const t = useTranslations('dashboard');

  const href = (() => {
    if (connection === 'success') return CAR_SHARING_PATH;
    if (connection === 'missing' || connection === 'failing') return carSharingConnectHref;
    return null;
  })();

  return (
    <article className={tileClassName}>
      <h3 className={tileTitleClassName}>{t('cards.carSharing.title')}</h3>
      <p className={tileBodyClassName}>
        <InlineCopy>{t('cards.carSharing.description')}</InlineCopy>
      </p>
      {connection === 'load-error' ? (
        <p className="mt-4 text-base leading-relaxed text-[var(--ui-danger)]">{t('cards.carSharing.loadError')}</p>
      ) : null}
      {href ? (
        <Link href={href} className="ui-btn ui-btn-secondary ui-btn-sm mt-6 self-start">
          {connection === 'success' ? t('cards.carSharing.cta') : t('cards.carSharing.connect')}
        </Link>
      ) : null}
    </article>
  );
}

export function DashboardPage({ name }: DashboardPageProps) {
  const t = useTranslations('dashboard');
  const carSharing = useCarSharingEnabled();
  const infosessions = useFeatureFlag(NATIVE_INFOSESSIONS_FEATURE_FLAG);
  const playConnector = usePlayConnectorStatus();
  const connection: CarSharingConnection | null =
    playConnector.state === 'loading' ? null : carSharingConnectionFromStatus(playConnector.status?.status);
  const ongoing = useOngoingOnboarding();

  return (
    <PublicPage>
      <div className="flex items-center gap-5">
        <UserInitialsAvatar name={name} className="size-16 text-2xl" />
        <div>
          <h1 className="ui-display text-[32px] leading-tight font-bold sm:text-[40px]">{t('title', { name })}</h1>
          <p className="mt-1 text-lg leading-relaxed text-[var(--ui-ink-muted)]">
            <InlineCopy>{t('intro')}</InlineCopy>
          </p>
        </div>
      </div>

      <div className="mt-10 space-y-5">
        {ongoing.progress ? <OnboardingContinueBlock progress={ongoing.progress} /> : null}
        {connection === 'missing' && !ongoing.loading && !ongoing.progress ? <PlayConnectNudge /> : null}
        {connection === 'success' || connection === 'failing' ? <DegappLegacyBlock /> : null}

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {carSharing === 'enabled' && connection !== null && connection !== 'missing' ? (
            <CarSharingDashboardCard connection={connection} />
          ) : null}

          <article className={tileClassName}>
            <h3 className={tileTitleClassName}>{t('cards.faq.title')}</h3>
            <p className={tileBodyClassName}>
              <InlineCopy>{t('cards.faq.description')}</InlineCopy>
            </p>
            <Link href="/app/faq" className="ui-ghost mt-6 self-start text-base">
              {t('cards.faq.cta')}
            </Link>
          </article>

          {infosessions === 'enabled' ? (
            <InfosessionsCard className={tileClassName} titleClassName={tileTitleClassName} bodyClassName={tileBodyClassName} />
          ) : null}
        </div>
      </div>
    </PublicPage>
  );
}
