'use client';

import { useTranslations } from 'next-intl';

import { NATIVE_INFOSESSIONS_FEATURE_FLAG } from '@/domain/feature-flag.model';
import { Permission } from '@/domain/permission.model';
import { PublicPage } from '@/app/components/public/public-shell';
import { useIsInfosessionAdmin } from '@/app/infosessions/lib/use-infosession-admin';
import { useFeatureFlag } from '@/app/lib/use-feature-flag';
import { useAccess } from '@/app/lib/role';

// The volunteer tool only exists once the feature is live; before that, admins use the admin area.
export function VolunteerInfosessionsGate({ children }: { children: (isAdmin: boolean) => React.ReactNode }) {
  const t = useTranslations('infosessions');
  const { hasPermission, isPending } = useAccess();
  const isAdmin = useIsInfosessionAdmin();
  const flag = useFeatureFlag(NATIVE_INFOSESSIONS_FEATURE_FLAG);
  const canHost = isAdmin || hasPermission(Permission.INFOSESSION_HOST);

  if (isPending || flag === 'loading') {
    return (
      <PublicPage>
        <div className="flex min-h-[30vh] items-center justify-center">
          <div className="size-8 animate-spin rounded-full border-4 border-[var(--public-brand)] border-t-transparent" />
        </div>
      </PublicPage>
    );
  }

  if (!canHost || flag !== 'enabled') {
    return (
      <PublicPage>
        <p className="text-muted-foreground py-16 text-center">{canHost ? t('notAvailableYet') : t('errors.forbidden')}</p>
      </PublicPage>
    );
  }

  return <PublicPage>{children(isAdmin)}</PublicPage>;
}
