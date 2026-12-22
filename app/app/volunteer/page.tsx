'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';

import { NATIVE_INFOSESSIONS_FEATURE_FLAG } from '@/domain/feature-flag.model';
import { Permission } from '@/domain/permission.model';
import { PublicPage } from '@/app/components/public/public-shell';
import { useFeatureFlag } from '@/app/lib/use-feature-flag';
import { useAccess } from '@/app/lib/role';

const tileClassName = 'ui-panel flex h-full flex-col p-6 sm:p-7';

export default function VolunteerPage() {
  const t = useTranslations('apps.volunteer');
  const { hasPermission } = useAccess();
  const infosessionsFlag = useFeatureFlag(NATIVE_INFOSESSIONS_FEATURE_FLAG);
  const isInfosessionAdmin = hasPermission(Permission.ADMIN) || hasPermission(Permission.INFOSESSION_ADMIN);
  const canHost = hasPermission(Permission.INFOSESSION_HOST) || isInfosessionAdmin;
  // Admins prepare infosessions in the admin area; the volunteer tool only appears once the flag is on.
  const showInfosessions = canHost && infosessionsFlag === 'enabled';

  return (
    <PublicPage>
      <h1 className="text-foreground text-[36px] leading-tight font-bold tracking-tight sm:text-[40px]">{t('label')}</h1>
      <p className="text-muted-foreground mt-2 max-w-2xl text-sm leading-relaxed">{showInfosessions ? t('toolsIntro') : t('subtitle')}</p>
      {showInfosessions ? (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <article className={tileClassName}>
            <h2 className="ui-display text-[22px] leading-tight font-bold">{t('tools.infosessions.title')}</h2>
            <p className="mt-2 flex-1 text-base leading-relaxed text-[var(--ui-ink-muted)]">{t('tools.infosessions.description')}</p>
            <Link href="/app/volunteer/infosessions" className="ui-btn ui-btn-secondary ui-btn-sm mt-6 self-start">
              {t('tools.infosessions.cta')}
            </Link>
          </article>
        </div>
      ) : null}
    </PublicPage>
  );
}
