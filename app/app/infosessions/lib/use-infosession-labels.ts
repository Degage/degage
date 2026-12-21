'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useCallback } from 'react';

import { InfosessionEnrollmentStatus } from '@/domain/infosession-enrollment.model';
import { InfosessionStatus, InfosessionType } from '@/domain/infosession.model';
import { formatInfosessionDateTime } from '@/domain/infosession-time';

export function useInfosessionLabels() {
  const t = useTranslations('infosessions');
  const locale = useLocale();

  const typeLabel = useCallback(
    (session: { type: InfosessionType; typeDescription?: string | null }) => {
      if (session.type === InfosessionType.OTHER && session.typeDescription) return session.typeDescription;
      return t(`types.${session.type}`);
    },
    [t],
  );
  const statusLabel = useCallback((status: InfosessionStatus) => t(`statuses.${status}`), [t]);
  const enrollmentStatusLabel = useCallback((status: InfosessionEnrollmentStatus) => t(`enrollmentStatuses.${status}`), [t]);
  const dateTime = useCallback((value: Date | string) => formatInfosessionDateTime(value, locale), [locale]);
  const registrations = useCallback(
    (session: { enrolledCount: number; maxParticipants: number | null }) =>
      session.maxParticipants == null ? String(session.enrolledCount) : `${session.enrolledCount} / ${session.maxParticipants}`,
    [],
  );

  return { t, locale, typeLabel, statusLabel, enrollmentStatusLabel, dateTime, registrations };
}
