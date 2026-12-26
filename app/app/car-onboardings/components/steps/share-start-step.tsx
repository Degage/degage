'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { toast } from 'sonner';

import { type CalendarDate, addCalendarMonths, formatCalendarDate } from '@/domain/calendar-date';
import {
  CAR_ONBOARDING_CAR_NAME_MAX_LENGTH,
  carOnboardingCarNameSchema,
  getEarliestShareStartDate,
  getLatestShareStartDate,
} from '@/domain/car-onboarding.model';
import { InlineCopy } from '@/app/components/inline-copy';
import { apiGet, apiPut } from '@/app/lib/api-client';
import { parseApiErrorMessage } from '@/app/lib/parse-api-error-message';

import { PublicField, PublicInfoPanel, PublicInput, PublicPanel } from '../public-ui';
import { StepActions } from '../step-actions';
import { StepLayout } from '../step-layout';
import { useCarOnboarding } from '../../lib/car-onboarding-context';
import styles from '../../car-onboarding-public.module.css';

type MonthCell = {
  date: CalendarDate;
  locked: boolean;
  earliest: boolean;
};

type AvailabilityState = 'idle' | 'checking' | 'available' | 'taken' | 'invalid';

const CAR_NAME_AVAILABILITY_DEBOUNCE_MS = 1000;

const buildMonthCells = (earliest: CalendarDate, latest: CalendarDate, saved: CalendarDate | null): MonthCell[] => {
  const lockedLead = 2;
  const cells: MonthCell[] = [];
  for (let month = addCalendarMonths(earliest, -lockedLead); month <= latest; month = addCalendarMonths(month, 1)) {
    cells.push({ date: month, locked: month < earliest && month !== saved, earliest: month === earliest });
  }
  return cells;
};

const formatMonthShort = (date: CalendarDate, locale: string): string =>
  formatCalendarDate(date, locale, { month: 'short' }).replace(/\.$/, '');

const formatYearShort = (date: CalendarDate): string => date.slice(2, 4);

const formatShareStartLabel = (date: CalendarDate, locale: string): string =>
  formatCalendarDate(date, locale, { day: 'numeric', month: 'long', year: 'numeric' });

const sanitizeCarNameInput = (value: string): string => value.replace(/[^A-Za-z0-9]/g, '').slice(0, CAR_ONBOARDING_CAR_NAME_MAX_LENGTH);

export function ShareStartStep() {
  const t = useTranslations('carOnboardingPublic');
  const locale = useLocale();
  const { carOnboarding, reload } = useCarOnboarding();

  const earliest = useMemo(() => getEarliestShareStartDate(carOnboarding), [carOnboarding]);
  const latest = useMemo(() => getLatestShareStartDate(), []);
  const savedShareStart = carOnboarding.shareStartDate;
  const months = useMemo(() => buildMonthCells(earliest, latest, savedShareStart), [earliest, latest, savedShareStart]);

  const [selected, setSelected] = useState<CalendarDate | null>(savedShareStart);
  const [carName, setCarName] = useState(() => carOnboarding.carName ?? '');
  const [availability, setAvailability] = useState<AvailabilityState>(() =>
    carOnboarding.carName && carOnboardingCarNameSchema.safeParse(carOnboarding.carName).success ? 'available' : 'idle',
  );
  const [isSaving, setIsSaving] = useState(false);
  const requestIdRef = useRef(0);

  useEffect(() => {
    setSelected(carOnboarding.shareStartDate);
  }, [carOnboarding.shareStartDate]);

  useEffect(() => {
    setCarName(carOnboarding.carName ?? '');
    if (carOnboarding.carName && carOnboardingCarNameSchema.safeParse(carOnboarding.carName).success) {
      setAvailability('available');
    }
  }, [carOnboarding.carName]);

  useEffect(() => {
    if (!carOnboarding.id) return;

    const parsed = carOnboardingCarNameSchema.safeParse(carName);
    if (!parsed.success) {
      setAvailability(carName.trim() === '' ? 'idle' : 'invalid');
      return;
    }

    if (carOnboarding.carName != null && carOnboarding.carName.toLowerCase() === parsed.data.toLowerCase()) {
      setAvailability('available');
      return;
    }

    setAvailability('checking');
    const requestId = ++requestIdRef.current;
    const timeoutId = window.setTimeout(() => {
      void (async () => {
        try {
          const response = await apiGet(
            `/api/car-onboardings/${carOnboarding.id}/car-name-availability?carName=${encodeURIComponent(parsed.data)}`,
          );
          if (requestId !== requestIdRef.current) return;
          if (!response.ok) {
            setAvailability('idle');
            return;
          }
          const body = (await response.json()) as { available?: boolean };
          if (requestId !== requestIdRef.current) return;
          setAvailability(body.available === true ? 'available' : 'taken');
        } catch {
          if (requestId !== requestIdRef.current) return;
          setAvailability('idle');
        }
      })();
    }, CAR_NAME_AVAILABILITY_DEBOUNCE_MS);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [carName, carOnboarding.carName, carOnboarding.id]);

  const handleSave = async (): Promise<boolean> => {
    if (!carOnboarding.id || selected == null) return false;
    const parsedName = carOnboardingCarNameSchema.safeParse(carName);
    if (!parsedName.success || availability === 'taken' || availability === 'checking') return false;

    setIsSaving(true);
    try {
      const response = await apiPut(`/api/car-onboardings/${carOnboarding.id}/share-start`, {
        shareStartDate: selected,
        carName: parsedName.data,
      });
      if (!response.ok) {
        const code = await response
          .clone()
          .json()
          .then((body: { code?: string }) => body.code)
          .catch(() => undefined);
        if (code === 'car_name_taken') {
          setAvailability('taken');
          toast.error(t('steps.shareStart.carNameTaken'));
          return false;
        }
        toast.error(await parseApiErrorMessage(response, t('errors.save')));
        return false;
      }
      toast.success(t('saveSuccess'));
      await reload();
      return true;
    } catch {
      toast.error(t('errors.save'));
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  const canSave = !isSaving && selected != null && availability === 'available' && carOnboardingCarNameSchema.safeParse(carName).success;

  return (
    <StepLayout stepId="share-start">
      <PublicInfoPanel title={t('steps.shareStart.panelTitle')} body={t('steps.shareStart.panelBody')} />
      <PublicPanel>
        <PublicField
          label={t('steps.shareStart.carNameLabel')}
          hint={
            availability === 'invalid'
              ? t('steps.shareStart.carNameInvalid')
              : availability === 'taken'
                ? t('steps.shareStart.carNameTaken')
                : availability === 'checking'
                  ? t('steps.shareStart.carNameChecking')
                  : availability === 'available'
                    ? t('steps.shareStart.carNameAvailable')
                    : t('steps.shareStart.carNameHint')
          }
        >
          <PublicInput
            type="text"
            value={carName}
            autoComplete="off"
            maxLength={CAR_ONBOARDING_CAR_NAME_MAX_LENGTH}
            onChange={(e) => setCarName(sanitizeCarNameInput(e.target.value))}
          />
        </PublicField>
      </PublicPanel>
      <PublicPanel>
        <PublicField label={t('steps.shareStart.shareStartDateLabel')}>
          <div className={styles.shareStartLegend}>
            <span>{t('steps.shareStart.legendLocked')}</span>
            <span>{t('steps.shareStart.legendAvailable')}</span>
          </div>
          <div className={styles.shareStartTimeline} role="listbox" aria-label={t('steps.shareStart.shareStartDateLabel')}>
            {months.map((cell) => {
              const isSelected = selected === cell.date;
              const className = [
                styles.shareStartMonth,
                cell.locked ? styles.shareStartMonthLocked : '',
                cell.earliest ? styles.shareStartMonthEarliest : '',
                isSelected ? styles.shareStartMonthSelected : '',
              ]
                .filter(Boolean)
                .join(' ');

              return (
                <button
                  key={cell.date}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  aria-disabled={cell.locked}
                  disabled={cell.locked}
                  className={className}
                  onClick={() => {
                    if (!cell.locked) setSelected(cell.date);
                  }}
                >
                  {cell.earliest ? <span className={styles.shareStartEarliestBadge}>{t('steps.shareStart.earliestBadge')}</span> : null}
                  <span className={styles.shareStartMonthLabel}>{formatMonthShort(cell.date, locale)}</span>
                  <span className={styles.shareStartYearLabel}>&apos;{formatYearShort(cell.date)}</span>
                </button>
              );
            })}
          </div>
          <p className={styles.shareStartHelper}>
            <InlineCopy>
              {carOnboarding.hasInsuranceContract
                ? t('steps.shareStart.helperWithInsurance', { date: formatShareStartLabel(earliest, locale) })
                : t('steps.shareStart.helperWithoutInsurance', { date: formatShareStartLabel(earliest, locale) })}
            </InlineCopy>
          </p>
          {selected != null ? (
            <div className={styles.shareStartSummary}>
              <div className={styles.shareStartSummaryLabel}>{formatShareStartLabel(selected, locale)}</div>
              <div className={styles.shareStartSummaryHint}>
                <InlineCopy>{t('steps.shareStart.selectedHint')}</InlineCopy>
              </div>
            </div>
          ) : null}
        </PublicField>
      </PublicPanel>
      <StepActions stepId="share-start" onSave={handleSave} saveDisabled={!canSave} />
    </StepLayout>
  );
}
