'use client';

import { useCallback } from 'react';
import { useTranslations } from 'next-intl';

export function useInfosessionSaveErrors() {
  const t = useTranslations('infosessions');
  const tCommon = useTranslations('admin.common');
  return useCallback(
    (code: string | null, fieldErrors: Record<string, string>): string => {
      const known: Record<string, string> = {
        infosession_online_overlap: t('errors.onlineOverlap'),
        infosession_capacity_below_enrolled: t('errors.capacityBelowEnrolled'),
        infosession_type_not_allowed: t('errors.typeNotAllowed'),
        infosession_type_locked: t('errors.typeLocked'),
        infosession_invalid_state: t('errors.invalidState'),
      };
      if (code && known[code]) return known[code];
      return Object.keys(fieldErrors).length > 0 ? t('errors.checkFields') : tCommon('feedback.saveError');
    },
    [t, tCommon],
  );
}
