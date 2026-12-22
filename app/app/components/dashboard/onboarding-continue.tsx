'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';

import { type StepRules, computeStepState, isStepComplete } from '@/app/car-onboardings/lib/compute-step-state';
import { useFeatureFlag } from '@/app/lib/use-feature-flag';
import { NATIVE_INFOSESSIONS_FEATURE_FLAG } from '@/domain/feature-flag.model';
import { getStepDefinition } from '@/app/car-onboardings/lib/steps-config';
import { STEP_IDS } from '@/app/car-onboardings/lib/types';
import type { CarOnboarding } from '@/domain/car-onboarding.model';

type OnboardingProgress = {
  onboarding: CarOnboarding;
  done: number;
  total: number;
  nextStepTitleKey: string | null;
};

// An onboarding is ongoing until its contract step is done; the most recently updated one wins.
const ongoingProgress = (records: CarOnboarding[], rules: StepRules): OnboardingProgress | null => {
  const onboarding = records.find((record) => !isStepComplete('contract', record));
  if (!onboarding?.id) return null;
  const done = STEP_IDS.filter((stepId) => isStepComplete(stepId, onboarding)).length;
  const nextStep =
    STEP_IDS.find((stepId) => computeStepState(stepId, onboarding, rules) === 'todo') ??
    STEP_IDS.find((stepId) => !isStepComplete(stepId, onboarding));
  return {
    onboarding,
    done,
    total: STEP_IDS.length,
    nextStepTitleKey: nextStep ? (getStepDefinition(nextStep)?.titleKey ?? null) : null,
  };
};

export function useOngoingOnboarding() {
  const [state, setState] = useState<{ loading: boolean; progress: OnboardingProgress | null }>({ loading: true, progress: null });
  const nativeInfosessions = useFeatureFlag(NATIVE_INFOSESSIONS_FEATURE_FLAG);

  useEffect(() => {
    if (nativeInfosessions === 'loading') return;
    const rules: StepRules = { nativeInfosessions: nativeInfosessions === 'enabled' };
    let cancelled = false;
    fetch('/api/car-onboardings/mine')
      .then((response) => (response.ok ? response.json() : { records: [] }))
      .then((data: { records: CarOnboarding[] }) => {
        if (!cancelled) setState({ loading: false, progress: ongoingProgress(data.records ?? [], rules) });
      })
      .catch(() => {
        if (!cancelled) setState({ loading: false, progress: null });
      });
    return () => {
      cancelled = true;
    };
  }, [nativeInfosessions]);

  return state;
}

const carLabel = (onboarding: CarOnboarding): string | null => {
  const model = [onboarding.brand?.name, onboarding.carType?.name].filter(Boolean).join(' ');
  return model || onboarding.carName || null;
};

export function OnboardingContinueBlock({ progress }: { progress: OnboardingProgress }) {
  const t = useTranslations('dashboard');
  const tSteps = useTranslations('carOnboardingPublic');
  const { onboarding, done, total, nextStepTitleKey } = progress;
  const car = carLabel(onboarding);
  const percent = Math.round((done / total) * 100);

  return (
    <section className="rounded-[16px] bg-[var(--ui-butter)]">
      <div className="max-w-3xl px-6 py-8 sm:px-10 sm:py-10">
        <p className="text-[15px] font-bold text-[var(--ui-ink)]">{t('nextStep')}</p>
        <h2 className="ui-display mt-2 text-[30px] leading-tight font-bold sm:text-[36px]">{t('onboarding.title')}</h2>
        {car ? <p className="mt-2 text-lg text-[var(--ui-ink)]">{car}</p> : null}

        <div className="mt-6 max-w-md">
          <div
            className="h-2.5 overflow-hidden rounded-full bg-[var(--ui-surface)]"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={done}
            aria-label={t('onboarding.progress', { done, total })}
          >
            <div className="h-full rounded-full bg-[var(--ui-primary)]" style={{ width: `${percent}%` }} />
          </div>
          <p className="mt-2 text-[15px] font-semibold text-[var(--ui-ink)]">{t('onboarding.progress', { done, total })}</p>
          {nextStepTitleKey ? (
            <p className="mt-1 text-[15px] text-[var(--ui-ink)]">{t('onboarding.next', { step: tSteps(nextStepTitleKey) })}</p>
          ) : null}
        </div>

        <Link href={`/app/car-onboardings/${onboarding.id}`} className="ui-btn ui-btn-primary mt-7">
          {t('onboarding.cta')}
        </Link>
      </div>
    </section>
  );
}
