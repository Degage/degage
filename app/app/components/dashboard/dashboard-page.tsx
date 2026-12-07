'use client';

import Link from 'next/link';
import { CalendarDays, Car, CircleHelp, ExternalLink, Link2, Shield } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

import {
  CAR_SHARING_DASHBOARD_PATH,
  CAR_SHARING_PATH,
  type CarSharingConnection,
  carSharingConnectHref,
  carSharingConnectionFromStatus,
} from '@/app/car-sharing/access';
import { DEGAPP_URL, degappConnectHref } from '@/app/degapp-connect/paths';
import { InlineCopy } from '@/app/components/inline-copy';
import styles from '@/app/components/public/public-theme.module.css';
import { PublicPage } from '@/app/components/public/public-shell';
import { Button } from '@/app/components/ui/button';
import { useAccess } from '@/app/lib/role';
import { Permission } from '@/domain/permission.model';
import { useCarSharingEnabled } from '@/app/lib/use-car-sharing-enabled';
import { usePlayConnectorStatus } from '@/app/lib/use-play-connector-status';

type DashboardPageProps = {
  name: string;
};

const cardClassName = 'flex h-full flex-col rounded-xl border border-stone-200/80 bg-white p-6 shadow-none';

const iconWellClassName =
  'flex size-10 shrink-0 items-center justify-center self-start rounded-lg bg-[var(--public-icon-bg)] text-[var(--public-accent-strong)]';

const iconClassName = 'size-5 shrink-0';

const dashboardCardButtonClassName = 'mt-6 h-11 w-fit rounded-lg bg-[var(--public-brand)] px-6 text-white hover:bg-[var(--public-brand-hover)]';

function DegappDashboardCard({ children }: { children: ReactNode }) {
  return (
    <section className={`${styles.shinyCard} h-full`}>
      <article className="flex h-full flex-col rounded-[9px] bg-white p-6">{children}</article>
    </section>
  );
}

function PlayConnectNudge() {
  const t = useTranslations('dashboard.playNudge');

  return (
    <DegappDashboardCard>
      <span className={iconWellClassName} aria-hidden>
        <Link2 className={iconClassName} />
      </span>
      <h2 className="mt-4 text-lg font-bold text-stone-900">{t('title')}</h2>
      <p className="mt-2 flex-1 text-[15px] leading-relaxed text-stone-600">
        <InlineCopy>{t('description')}</InlineCopy>
      </p>
      <Button className={dashboardCardButtonClassName} asChild>
        <Link href={degappConnectHref(CAR_SHARING_DASHBOARD_PATH)}>{t('cta')}</Link>
      </Button>
    </DegappDashboardCard>
  );
}

function DegappLegacyBlock() {
  const t = useTranslations('dashboard.degappLegacy');

  return (
    <article className={cardClassName}>
      <span className={iconWellClassName} aria-hidden>
        <Link2 className={iconClassName} />
      </span>
      <h2 className="mt-4 text-lg font-bold text-stone-900">{t('title')}</h2>
      <div className="mt-2 flex-1 text-[15px] leading-relaxed text-stone-600">
        <p>
          <InlineCopy>{t('description')}</InlineCopy>
        </p>
        <ul className="mt-3 space-y-1">
          <li>• {t('canDo.simulation')}</li>
          <li>• {t('canDo.onboarding')}</li>
          <li>• {t('canDo.help')}</li>
        </ul>
        <p className="mt-3">
          <InlineCopy>{t('elsewhere')}</InlineCopy>
        </p>
      </div>
      <Button className={dashboardCardButtonClassName} asChild>
        <a href={DEGAPP_URL} target="_blank" rel="noopener noreferrer">
          {t('cta')}
          <ExternalLink className="size-4" aria-hidden />
        </a>
      </Button>
    </article>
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
    <article className={cardClassName}>
      <span className={iconWellClassName} aria-hidden>
        <CalendarDays className={iconClassName} />
      </span>
      <h2 className="mt-4 text-lg font-bold text-stone-900">{t('cards.carSharing.title')}</h2>
      <p className="mt-2 flex-1 text-[15px] leading-relaxed text-stone-600">
        <InlineCopy>{t('cards.carSharing.description')}</InlineCopy>
      </p>
      {connection === 'load-error' ? (
        <p className="mt-4 text-[15px] leading-relaxed text-stone-600">{t('cards.carSharing.loadError')}</p>
      ) : null}
      {href ? (
        <Button className="mt-6 h-11 rounded-lg bg-[var(--public-brand)] px-6 text-white hover:bg-[var(--public-brand-hover)]" asChild>
          <Link href={href}>{connection === 'success' ? t('cards.carSharing.cta') : t('cards.carSharing.connect')}</Link>
        </Button>
      ) : null}
    </article>
  );
}

export function DashboardPage({ name }: DashboardPageProps) {
  const t = useTranslations('dashboard');
  const { hasPermission } = useAccess();
  const carSharing = useCarSharingEnabled();
  const playConnector = usePlayConnectorStatus();
  const connection: CarSharingConnection | null =
    playConnector.state === 'loading' ? null : carSharingConnectionFromStatus(playConnector.status?.status);

  return (
    <PublicPage>
      <h1 className="text-[28px] leading-tight font-extrabold tracking-tight text-stone-900">{t('title', { name })}</h1>
      <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-stone-600">
        <InlineCopy>{t('intro')}</InlineCopy>
      </p>

      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {connection === 'missing' ? <PlayConnectNudge /> : null}
        {connection === 'success' || connection === 'failing' ? <DegappLegacyBlock /> : null}
        <article className={cardClassName}>
          <span className={iconWellClassName} aria-hidden>
            <Car className={iconClassName} />
          </span>
          <h2 className="mt-4 text-lg font-bold text-stone-900">{t('cards.simulation.title')}</h2>
          <p className="mt-2 flex-1 text-[15px] leading-relaxed text-stone-600">
            <InlineCopy>{t('cards.simulation.description')}</InlineCopy>
          </p>
          <Button className="mt-6 h-11 rounded-lg bg-[var(--public-brand)] px-6 text-white hover:bg-[var(--public-brand-hover)]" asChild>
            <Link href="/app/simulation">{t('cards.simulation.cta')}</Link>
          </Button>
        </article>

        <article className={cardClassName}>
          <span className={iconWellClassName} aria-hidden>
            <CircleHelp className={iconClassName} />
          </span>
          <h2 className="mt-4 text-lg font-bold text-stone-900">{t('cards.faq.title')}</h2>
          <p className="mt-2 flex-1 text-[15px] leading-relaxed text-stone-600">
            <InlineCopy>{t('cards.faq.description')}</InlineCopy>
          </p>
          <Button variant="outline" className="mt-6 h-11 rounded-lg border-stone-300 text-stone-700 hover:bg-stone-50" asChild>
            <Link href="/app/faq">{t('cards.faq.cta')}</Link>
          </Button>
        </article>

        {carSharing === 'enabled' && connection !== null && connection !== 'missing' ? (
          <CarSharingDashboardCard connection={connection} />
        ) : null}

        {hasPermission(Permission.ADMIN) ? (
          <article className={cardClassName}>
            <span className={iconWellClassName} aria-hidden>
              <Shield className={iconClassName} />
            </span>
            <h2 className="mt-4 text-lg font-bold text-stone-900">{t('cards.admin.title')}</h2>
            <p className="mt-2 flex-1 text-[15px] leading-relaxed text-stone-600">
              <InlineCopy>{t('cards.admin.description')}</InlineCopy>
            </p>
            <Button variant="outline" className="mt-6 h-11 rounded-lg border-stone-300 text-stone-700 hover:bg-stone-50" asChild>
              <Link href="/app/admin">{t('cards.admin.cta')}</Link>
            </Button>
          </article>
        ) : null}
      </div>
    </PublicPage>
  );
}
