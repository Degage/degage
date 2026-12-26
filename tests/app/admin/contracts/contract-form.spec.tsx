import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}));
vi.mock('@/actions/car-onboarding/read', () => ({ readCarOnboarding: vi.fn() }));
vi.mock('@/actions/contract-type/read', () => ({ readContractTypeByCode: vi.fn() }));
vi.mock('@/storage/contract/contract.create', () => ({ dbContractCreate: vi.fn() }));
vi.mock('@/actions/contract/send', () => ({ sendContract: vi.fn() }));
vi.mock('@/storage/car-onboarding/car-onboarding.update', () => ({ dbCarOnboardingSetContract: vi.fn() }));
vi.mock('@/storage/user/user.read', () => ({ dbUserRead: vi.fn() }));

import { readCarOnboarding } from '@/actions/car-onboarding/read';
import { startCarOnboardingContract } from '@/actions/car-onboarding/start-contract';
import { readContractTypeByCode } from '@/actions/contract-type/read';
import { ContractForm } from '@/app/admin/contracts/components/contract-form';
import { BetterAuthRole } from '@/domain/better-auth-role.model';
import { dbContractCreate } from '@/storage/contract/contract.create';
import { contractToDbCreate } from '@/storage/contract/contract.mappers';
import { dbUserRead } from '@/storage/user/user.read';
import { carOnboarding } from '../../../builders/car-onboarding.builder';
import { contractType } from '../../../builders/contract-type.builder';
import { contract } from '../../../builders/contract.builder';
import { inBrowser, onServer, overHttp } from '../../../setup/time-zone';

/** 00:30 on 28 December in Belgium, still 27 December on the server. */
const JUST_AFTER_MIDNIGHT = new Date('2026-12-27T23:30:00.000Z');

const startContractWithoutShareStart = () => {
  vi.mocked(readCarOnboarding).mockResolvedValueOnce(carOnboarding({ owner: { id: 'user_owner_1' }, shareStartDate: null }));
  vi.mocked(readContractTypeByCode).mockResolvedValueOnce(contractType());
  vi.mocked(dbUserRead).mockResolvedValueOnce({ id: 'user_owner_1', name: 'Owner' } as never);
  vi.mocked(dbContractCreate).mockImplementationOnce(async (created) => ({ ...created, id: contract().id }));
  return startCarOnboardingContract('550e8400-e29b-41d4-a716-446655440000', { id: 'admin', role: BetterAuthRole.ADMIN });
};

describe('contract start date', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: JUST_AFTER_MIDNIGHT });
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it('is today in Belgium when the onboarding has no share start date', { fails: true }, async () => {
    await onServer(startContractWithoutShareStart);
    const created = vi.mocked(dbContractCreate).mock.calls[0]![0];

    expect(contractToDbCreate(created).startDate).toEqual(new Date('2026-12-28T00:00:00.000Z'));
  });

  it('shows in the form as the day the contract starts', { fails: true }, async () => {
    await onServer(startContractWithoutShareStart);
    const created = overHttp(vi.mocked(dbContractCreate).mock.calls[0]![0]);

    await inBrowser(() => {
      render(<ContractForm initialContract={created} onSubmit={vi.fn()} />);
    });

    expect(document.querySelector<HTMLInputElement>('input[type="date"]')!.value).toBe('2026-12-28');
  });
});
