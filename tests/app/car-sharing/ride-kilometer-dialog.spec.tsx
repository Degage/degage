import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, expect, it, vi } from 'vitest';

import { RideKilometerDialog } from '@/app/car-sharing/ride-kilometer-dialog';
import messages from '../../../messages/en.json';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it('previews the borrower’s estimated cost, then confirms the saved readings', async () => {
  const onSaved = vi.fn();
  vi.stubGlobal(
    'fetch',
    vi.fn(async (_url: string, init?: RequestInit) =>
      init?.method === 'POST'
        ? Response.json({ status: 'saved' })
        : Response.json({ mode: 'new', startKm: null, endKm: null, tariff: [44, 40, 36] }),
    ),
  );
  render(
    <NextIntlClientProvider
      locale="en"
      timeZone="Europe/Brussels"
      messages={{ carSharingPage: { kilometers: messages.carSharingPage.kilometers } }}
    >
      <RideKilometerDialog id={42} carName="Milo" dateRange="1 Dec 2026, 10:00–12:00" context="borrowed" onSaved={onSaved} />
    </NextIntlClientProvider>,
  );

  fireEvent.click(screen.getByRole('button', { name: /Enter kilometers/ }));
  fireEvent.change(await screen.findByLabelText('Starting odometer (km)'), { target: { value: '10000' } });
  fireEvent.change(screen.getByLabelText('Ending odometer (km)'), { target: { value: '10250' } });
  expect(screen.getByText('Estimated cost: €102.00')).toBeTruthy();

  const saveButton = screen.getByRole('button', { name: 'Save kilometers' });
  expect((saveButton as HTMLButtonElement).disabled).toBe(true);
  fireEvent.click(screen.getByRole('checkbox', { name: /no damage/ }));
  fireEvent.click(saveButton);
  await waitFor(() => expect(onSaved).toHaveBeenCalledWith('Kilometers saved · Distance: 250 km · Estimated cost: €102.00'));
});
