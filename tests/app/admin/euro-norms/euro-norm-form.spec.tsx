import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}));

import { EuroNormForm } from '@/app/admin/euro-norms/components/euro-norm-form';
import { type EuroNorm, euroNormSchema } from '@/domain/euro-norm.model';
import { dbEuroNormToDomain, euroNormToDbUpdate } from '@/storage/euro-norm/euro-norm.mappers';
import { inBrowser, onServer, overHttp } from '../../../setup/time-zone';

const row = {
  id: '550e8400-e29b-41d4-a716-446655440000',
  code: 'euro-6b',
  name: 'Euro 6b',
  group: 6,
  isActive: true,
  start: new Date('2015-09-01T00:00:00.000Z'),
  end: new Date('2018-08-31T00:00:00.000Z'),
  createdAt: new Date('2026-01-01T10:00:00.000Z'),
  updatedAt: new Date('2026-01-01T10:00:00.000Z'),
};

const dateInputs = () => Array.from(document.querySelectorAll<HTMLInputElement>('input[type="date"]'));

/** Opens the row in the admin form, submits it, and returns what the server writes to the database. */
const editAndSave = async (edit: () => void) => {
  const initial = overHttp(await onServer(() => dbEuroNormToDomain(row)));
  const payload = await inBrowser(async () => {
    const onSubmit = vi.fn<(euroNorm: EuroNorm) => Promise<void>>().mockResolvedValue();
    render(<EuroNormForm initialEuroNorm={initial} onSubmit={onSubmit} />);
    edit();
    fireEvent.submit(document.querySelector('form')!);
    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    return overHttp(onSubmit.mock.calls[0]![0]);
  });
  return onServer(() => euroNormToDbUpdate(euroNormSchema.parse(payload)));
};

describe('EuroNormForm dates', () => {
  beforeEach(() => {
    class ResizeObserverMock {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
    vi.stubGlobal('ResizeObserver', ResizeObserverMock);
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('keeps the validity period when an admin saves without touching it', { fails: true }, async () => {
    const data = await editAndSave(() => {});

    expect(data.start).toEqual(row.start);
    expect(data.end).toEqual(row.end);
  });

  it('stores the day an admin picks', { fails: true }, async () => {
    const data = await editAndSave(() => {
      fireEvent.change(dateInputs()[0]!, { target: { value: '2015-10-01' } });
    });

    expect(data.start).toEqual(new Date('2015-10-01T00:00:00.000Z'));
  });

  it('removes the end date when an admin clears it', { fails: true }, async () => {
    const data = await editAndSave(() => {
      fireEvent.change(dateInputs()[1]!, { target: { value: '' } });
    });

    expect(data.end).toBeNull();
  });
});
