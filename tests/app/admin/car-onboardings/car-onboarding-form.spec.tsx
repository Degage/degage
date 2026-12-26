import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
  useLocale: () => 'nl',
}));

vi.mock('@/storage/fuel-type/fuel-type.read', () => ({ dbFuelTypeRead: vi.fn() }));
vi.mock('@/storage/town/town.read', () => ({ dbTownRead: vi.fn() }));
vi.mock('@/storage/play-connector/play-connector.read', () => ({ dbPlayConnectorReadByUserId: vi.fn() }));
vi.mock('@/actions/simulation/read', () => ({ readSimulation: vi.fn() }));

import { mapCarOnboardingToPlayCar } from '@/actions/car-onboarding/map-to-play-car';
import { CarOnboardingForm, type CarOnboardingTabId } from '@/app/admin/car-onboardings/components/car-onboarding-form';
import {
  type CarOnboarding,
  carOnboardingInsurerInputSchema,
  carOnboardingSchema,
  shouldClearShareStartOnInsurerChange,
} from '@/domain/car-onboarding.model';
import { carOnboardingToDbUpdate } from '@/storage/car-onboarding/car-onboarding.mappers';
import { carOnboarding } from '../../../builders/car-onboarding.builder';
import { inBrowser, onServer, overHttp } from '../../../setup/time-zone';

const insurer = { id: '550e8400-e29b-41d4-a716-446655440010', name: 'Ethias' };

/** Fills in the only date field of a tab, saves, and returns the onboarding as the server reads it from the request. */
const pickDateAndSave = async (initial: CarOnboarding, tab: CarOnboardingTabId, value: string): Promise<CarOnboarding> => {
  const received = overHttp(initial);
  const payload = await inBrowser(async () => {
    const onSubmit = vi.fn<(row: CarOnboarding) => Promise<void>>().mockResolvedValue();
    render(<CarOnboardingForm initialCarOnboarding={received} activeTab={tab} onTabChange={() => {}} onSubmit={onSubmit} />);
    const input = document.querySelector<HTMLInputElement>('input[type="date"]')!;
    fireEvent.change(input, { target: { value } });
    fireEvent.submit(document.querySelector('form')!);
    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    cleanup();
    return overHttp(onSubmit.mock.calls[0]![0]);
  });
  return onServer(() => carOnboardingSchema.parse(payload));
};

describe('CarOnboardingForm dates', () => {
  beforeEach(() => {
    class ResizeObserverMock {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
    vi.stubGlobal('ResizeObserver', ResizeObserverMock);
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ records: [], total: 0 }) }));
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it.each([
    ['carInfo', 'firstRegisteredAt', {}],
    ['insurer', 'insurerContractStartedAt', { hasInsuranceContract: true, insurer }],
    ['roadAssistancePlan', 'existingRoadAssistancePlanEndDate', { hasExistingRoadAssistancePlan: true }],
    ['shareStart', 'shareStartDate', {}],
  ] as const)('stores the day an admin picks on the %s tab', { fails: true }, async (tab, field, data) => {
    const saved = await pickDateAndSave(carOnboarding(data), tab, '2027-03-01');

    expect((await onServer(() => carOnboardingToDbUpdate(saved)))[field]).toEqual(new Date('2027-03-01T00:00:00.000Z'));
  });

  it('sends the share start date an admin picked to Play', { fails: true }, async () => {
    const saved = await pickDateAndSave(carOnboarding(), 'shareStart', '2027-03-01');

    expect((await onServer(() => mapCarOnboardingToPlayCar(saved))).startSharing).toBe('2027-03-01');
  });

  it('sends the build year of a car registered on 1 January to Play', { fails: true }, async () => {
    const saved = await pickDateAndSave(carOnboarding(), 'carInfo', '2020-01-01');

    expect((await onServer(() => mapCarOnboardingToPlayCar(saved))).year).toBe(2020);
  });

  it('keeps the share start date when the owner saves the same insurer contract date again', { fails: true }, async () => {
    const withInsurer = await pickDateAndSave(carOnboarding({ hasInsuranceContract: true, insurer }), 'insurer', '2020-01-15');
    const saved = await pickDateAndSave(withInsurer, 'shareStart', '2027-03-01');

    const isCleared = await onServer(() => {
      const ownerInput = carOnboardingInsurerInputSchema.parse({
        hasInsuranceContract: true,
        insurer,
        insurerContractStartedAt: '2020-01-15',
      });
      const today = new Date('2026-12-26T12:00:00.000Z');
      return shouldClearShareStartOnInsurerChange(saved, { ...saved, ...ownerInput, insurer }, today as never);
    });

    expect(isCleared).toBe(false);
  });

  it.each(['firstRegisteredAt', 'insurerContractStartedAt'] as const)('removes %s when it is cleared', { fails: true }, (field) => {
    expect(carOnboardingToDbUpdate(carOnboarding({ [field]: null }))[field]).toBeNull();
  });
});
