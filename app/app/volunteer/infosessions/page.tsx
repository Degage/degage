'use client';

import { useTranslations } from 'next-intl';

import { InfosessionStaffList } from '@/app/infosessions/components/infosession-staff-list';

import { VolunteerInfosessionsGate } from './infosessions-gate';

export default function VolunteerInfosessionsPage() {
  const t = useTranslations('infosessions');
  return (
    <VolunteerInfosessionsGate>
      {(isAdmin) => (
        <div className="space-y-6">
          <div>
            <h1 className="ui-display text-[32px] leading-tight font-bold sm:text-[36px]">{t('volunteer.title')}</h1>
            <p className="text-muted-foreground mt-2 max-w-2xl">{isAdmin ? t('volunteer.introAdmin') : t('volunteer.intro')}</p>
          </div>
          <InfosessionStaffList basePath="/app/volunteer/infosessions" showHost={isAdmin} />
        </div>
      )}
    </VolunteerInfosessionsGate>
  );
}
