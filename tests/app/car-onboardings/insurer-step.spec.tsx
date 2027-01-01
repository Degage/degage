import type { ReactNode } from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { carOnboarding } from '../../builders/car-onboarding.builder';

const mocks = vi.hoisted(() => ({
  apiPut: vi.fn(),
  reload: vi.fn(),
  onboarding: null as unknown,
}));

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}));

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn(), message: vi.fn() },
}));

vi.mock('@/app/lib/api-client', () => ({
  apiPut: mocks.apiPut,
}));

vi.mock('@/app/car-onboardings/lib/car-onboarding-context', () => ({
  useCarOnboarding: () => ({ carOnboarding: mocks.onboarding, reload: mocks.reload }),
}));

vi.mock('@/app/car-onboardings/components/step-layout', () => ({
  StepLayout: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

vi.mock('@/app/car-onboardings/components/public-searchable-field', () => ({
  PublicSearchableField: () => null,
}));

vi.mock('@/app/car-onboardings/components/step-actions', () => ({
  StepActions: ({ onSave, saveDisabled }: { onSave: () => Promise<boolean>; saveDisabled?: boolean }) => (
    <button type="button" disabled={saveDisabled} onClick={() => void onSave()}>
      save
    </button>
  ),
}));

import { InsurerStep } from '@/app/car-onboardings/components/steps/insurer-step';

const insurer = { id: '550e8400-e29b-41d4-a716-446655440010', name: 'Ethias', supportsInstantOnboarding: false };

const renderStep = (insurerContractStartedAt: string | null) => {
  mocks.onboarding = carOnboarding({ hasInsuranceContract: true, insurer, insurerContractStartedAt });
  render(<InsurerStep />);
  return document.querySelector<HTMLInputElement>('input[type="date"]')!;
};

const typeUnreadableDate = (input: HTMLInputElement) => {
  Object.defineProperty(input, 'validity', { configurable: true, value: { badInput: true } });
  fireEvent.change(input, { target: { value: '' } });
};

describe('InsurerStep contract start date', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('shows an error and blocks saving when the entered date is not a valid date', () => {
    const input = renderStep('2020-01-15');

    typeUnreadableDate(input);

    expect(screen.getByText('steps.insurer.contractStartedAtInvalid')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'save' }).hasAttribute('disabled')).toBe(true);
  });

  it('flags a date left unfinished when the field loses focus', () => {
    const input = renderStep(null);

    Object.defineProperty(input, 'validity', { configurable: true, value: { badInput: true } });
    fireEvent.blur(input);

    expect(screen.getByText('steps.insurer.contractStartedAtInvalid')).toBeTruthy();
  });

  it('clears the saved start date when the owner empties the field', async () => {
    mocks.apiPut.mockResolvedValueOnce({ ok: true });
    const input = renderStep('2020-01-15');

    fireEvent.change(input, { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: 'save' }));

    await waitFor(() => expect(mocks.apiPut).toHaveBeenCalled());
    expect(mocks.apiPut.mock.calls[0][1]).toMatchObject({ hasInsuranceContract: true, insurerContractStartedAt: null });
  });
});
