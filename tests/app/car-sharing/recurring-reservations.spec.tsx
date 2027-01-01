import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, expect, it, vi } from 'vitest';
import { RecurringReservations } from '@/app/car-sharing/my-cars/recurring-reservations';
import messages from '../../../messages/en.json';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('asks before booking only the free dates and refreshes the list and calendar after the save', async () => {
  vi.setSystemTime(new Date('2026-12-22T10:00:00Z'));
  const attempts: boolean[] = [];
  const onChanged = vi.fn();
  vi.stubGlobal(
    'fetch',
    vi.fn(async (_url: string, init?: RequestInit) => {
      if (init?.method !== 'POST') {
        return Response.json({
          reservations: attempts.includes(true)
            ? [
                {
                  id: 21,
                  name: 'School run',
                  startDate: '2027-02-01',
                  endDate: '2027-02-17',
                  startTime: '16:45',
                  endTime: '17:00',
                  intervalWeeks: 2,
                  weekdays: ['TUESDAY', 'THURSDAY'],
                },
              ]
            : [],
        });
      }
      const { skipConflicts } = JSON.parse(String(init.body));
      attempts.push(skipConflicts);
      return skipConflicts ? Response.json({ status: 'saved' }) : Response.json({ code: 'conflict' }, { status: 409 });
    }),
  );
  render(
    <NextIntlClientProvider
      locale="en"
      timeZone="Europe/Brussels"
      messages={{ carSharingPage: { recurring: messages.carSharingPage.recurring } }}
    >
      <RecurringReservations car={{ pcId: 7, name: 'Milo' }} onChanged={onChanged} />
    </NextIntlClientProvider>,
  );
  await screen.findByText('This car has no active recurring reservations.');
  fireEvent.click(screen.getByRole('button', { name: 'Add recurring reservation' }));
  const form = within(screen.getByRole('dialog'));
  fireEvent.change(form.getByLabelText('Name'), { target: { value: 'School run' } });
  fireEvent.change(form.getByLabelText('Start date'), { target: { value: '2027-02-01' } });
  const endDate = form.getByLabelText('End date');
  fireEvent.change(endDate, { target: { value: '2027-02-01' } });
  const startTime = form.getByRole('combobox', { name: 'Start time' });
  const endTime = form.getByRole('combobox', { name: 'End time' });
  expect(within(startTime).queryByRole('option', { name: '16:57' })).toBeNull();
  expect(within(startTime).queryByRole('option', { name: '23:45' })).toBeNull();
  fireEvent.change(startTime, { target: { value: '16:45' } });
  expect(within(endTime).queryByRole('option', { name: '16:45' })).toBeNull();
  fireEvent.change(endTime, { target: { value: '17:00' } });
  fireEvent.change(startTime, { target: { value: '17:00' } });
  expect((endTime as HTMLSelectElement).value).toBe('');
  fireEvent.change(startTime, { target: { value: '16:45' } });
  fireEvent.change(endTime, { target: { value: '17:00' } });
  fireEvent.change(form.getByRole('combobox', { name: 'Repeat frequency' }), { target: { value: '2' } });
  fireEvent.click(form.getByRole('button', { name: 'Choose days' }));
  fireEvent.click(screen.getByRole('checkbox', { name: 'Tuesday' }));
  fireEvent.click(screen.getByRole('checkbox', { name: 'Thursday' }));
  fireEvent.click(form.getByRole('button', { name: 'Create recurring reservation' }));
  expect(form.getByRole('alert').textContent).toBe('Choose a weekday that occurs between the start and end dates.');
  expect(attempts).toEqual([]);

  fireEvent.change(endDate, { target: { value: '2027-02-17' } });
  fireEvent.click(form.getByRole('button', { name: 'Create recurring reservation' }));

  const bookAvailable = await form.findByRole('button', { name: 'Book available dates' });
  expect(attempts).toEqual([false]);
  fireEvent.click(bookAvailable);
  expect(await screen.findByText('School run', { selector: 'p' })).toBeTruthy();
  expect(attempts).toEqual([false, true]);
  expect(onChanged).toHaveBeenCalledOnce();
});
