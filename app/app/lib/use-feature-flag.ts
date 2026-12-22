'use client';

import { useEffect, useState } from 'react';

import { type FeatureFlag } from '@/domain/feature-flag.model';
import { Page } from '@/domain/page.model';
import { MaxTake } from '@/domain/utils';

export type FeatureFlagAvailability = 'loading' | 'enabled' | 'disabled';

export function useFeatureFlag(code: string): FeatureFlagAvailability {
  const [availability, setAvailability] = useState<FeatureFlagAvailability>('loading');

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const response = await fetch(`/api/feature-flags?${new URLSearchParams({ take: String(MaxTake) }).toString()}`);
        if (!response.ok) {
          if (!cancelled) setAvailability('disabled');
          return;
        }
        const result: Page<FeatureFlag> = await response.json();
        const flag = result.records.find((item) => item.code === code);
        if (!cancelled) setAvailability(flag?.enabled === true ? 'enabled' : 'disabled');
      } catch {
        if (!cancelled) setAvailability('disabled');
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [code]);

  return availability;
}
