import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const replace = vi.hoisted(() => vi.fn());

vi.mock('next-intl', () => ({
  useLocale: () => 'en',
  useTranslations: () => (key: string, values?: { distance?: number }) => (values?.distance == null ? key : `${values.distance} km`),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace }),
}));

vi.mock('@/app/lib/auth', () => ({
  authClient: {
    useSession: () => ({ data: { user: { id: 'user-1' } }, isPending: false }),
  },
}));

vi.mock('@/app/lib/use-car-sharing-enabled', () => ({
  useCarSharingEnabled: () => 'enabled',
}));
vi.mock('@/app/lib/posthog', () => ({ capture: vi.fn() }));

import MyReservationsPage from '@/app/car-sharing/reservations/page';
import CarSharingPage from '@/app/car-sharing/page';
import { CarSharingContent } from '@/app/car-sharing/search-content';
import CarSharingSearchPage from '@/app/car-sharing/search/page';
import MyCarsPage from '@/app/car-sharing/my-cars/page';
import { ReservationDialog } from '@/app/car-sharing/reservation-dialog';
import { capture } from '@/app/lib/posthog';

const okJson = (body: unknown) => ({
  ok: true,
  json: async () => body,
});

const mockFetchRoutes = (routes: Record<string, unknown>) =>
  vi.fn<(input: RequestInfo | URL, init?: RequestInit) => Promise<unknown>>(async (input) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    if (url in routes) return okJson(routes[url]);
    if (url === '/api/car-sharing/my-cars') return okJson({ cars: [] });
    return okJson({ reservations: [] });
  });

describe('CarSharingContent', () => {
  afterEach(() => {
    cleanup();
    replace.mockClear();
    vi.mocked(capture).mockClear();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('keeps the reservations link and search form visible when there are no reservations', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(okJson({ status: 'success', reservations: [] })));
    render(<CarSharingContent />);

    await waitFor(() => expect(screen.queryByText('loading')).toBeNull());
    expect(screen.queryByText('next')).toBeNull();
    expect(screen.getByRole('button', { name: 'search' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'reservations.title' }).getAttribute('href')).toBe('/app/car-sharing/reservations');
  });

  it('shows the next reservation before the search form', async () => {
    const reservation = {
      reservationPcId: 1,
      carPcId: 4,
      carName: 'Milo',
      details: { ownerName: 'Car owner', ownerPhone: '+32 123', remarks: ['Pickup note'] },
      startsAt: '2026-12-07T08:00:00Z',
      endsAt: '2026-12-07T12:00:00Z',
      status: 'requested',
    };
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ reservations: [reservation] }) }));
    render(<CarSharingContent />);
    const car = await screen.findByRole('link', { name: /Milo/ });
    expect(screen.getByRole('img', { name: 'Milo' }).getAttribute('src')).toBe('/api/car-sharing/cars/4/picture');
    expect(car.getAttribute('href')).toBe('/app/car-sharing/reservations');
    expect(screen.getByText('pending')).toBeTruthy();
    const call = screen.getByRole('link', { name: 'callOwner' });
    const email = screen.getByRole('link', { name: 'emailCar' });
    expect(call.getAttribute('href')).toBe('tel:+32123');
    expect(email.getAttribute('href')).toBe('mailto:milo@degage.be');
    for (const detail of [call, email, screen.getByText('Pickup note'), screen.getByText('Car owner')]) {
      expect(detail.closest('.ph-no-capture')).not.toBeNull();
    }
    expect(screen.queryByText('+32 123')).toBeNull();
    expect(screen.queryByText('milo@degage.be')).toBeNull();
    expect(car.compareDocumentPosition(screen.getByRole('button', { name: 'search' })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('pages through My reservations', async () => {
    const trip = { reservationPcId: 1, carName: 'Milo', startsAt: '2026-12-07T08:00:00Z', endsAt: '2026-12-07T12:00:00Z', status: 'requested' };
    vi.stubGlobal(
      'fetch',
      mockFetchRoutes({
        '/api/play-connector': { status: 'success' },
        '/api/car-sharing/reservations': { reservations: [trip], hasMore: true },
        '/api/car-sharing/reservations?page=2': { reservations: [{ ...trip, reservationPcId: 2, carName: 'Pip', status: 'confirmed' }] },
      }),
    );
    render(<MyReservationsPage />);
    expect(await screen.findByText('Milo')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'nextPage' }));
    expect(await screen.findByText('Pip')).toBeTruthy();
    expect(screen.getByText('accepted')).toBeTruthy();
    expect(screen.queryByText('Milo')).toBeNull();
  });

  it('shows both unfinished ride statuses above upcoming reservations', async () => {
    const dates = { startsAt: '2026-12-03T08:00:00Z', endsAt: '2026-12-03T12:00:00Z' };
    vi.stubGlobal(
      'fetch',
      mockFetchRoutes({
        '/api/play-connector': { status: 'success' },
        '/api/car-sharing/reservations?view=attention': {
          reservations: [
            { ...dates, reservationPcId: 1, carPcId: 4, carName: 'Milo', status: 'awaitingDetails' },
            { ...dates, reservationPcId: 2, carName: 'Pip', status: 'detailsRejected' },
          ],
        },
        '/api/car-sharing/reservations': {
          reservations: [{ ...dates, reservationPcId: 3, carName: 'Cleo', status: 'confirmed' }],
        },
      }),
    );

    render(<MyReservationsPage />);

    const attention = await screen.findByRole('region', { name: 'reservations.attention' });
    const upcoming = screen.getByRole('region', { name: 'reservations.upcoming' });
    expect(attention.compareDocumentPosition(upcoming) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(await within(attention).findByRole('img', { name: 'Milo' })).toBeTruthy();
    expect(within(attention).getByText('awaitingDetails')).toBeTruthy();
    expect(within(attention).getByText('detailsRejected')).toBeTruthy();
    const edit = within(attention).getByRole('link', { name: /editInDegapp.*Milo/ });
    expect(edit.getAttribute('href')).toBe('https://degapp.be/trip/edit?id=1');
    expect(capture).not.toHaveBeenCalled();
    fireEvent.click(edit);
    expect(capture).toHaveBeenCalledWith('car_sharing_ride_edit_clicked', { ride_status: 'awaitingDetails' });
    expect(
      within(attention)
        .getByRole('link', { name: /editInDegapp.*Pip/ })
        .getAttribute('href'),
    ).toBe('https://degapp.be/trip/edit?id=2');
    expect(await within(upcoming).findByText('Cleo')).toBeTruthy();
  });

  it('keeps the tile and message on failure, then removes the booked car from the results and refreshes the next reservation', async () => {
    const trip = {
      reservationPcId: 42,
      carPcId: 7,
      carName: 'Milo',
      status: 'requested',
      startsAt: '2029-12-10T09:00:00Z',
      endsAt: '2029-12-10T11:00:00Z',
    };
    let attempts = 0;
    const searchId = '23dJ8aK62nDdAbcjvD2_a';
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string, init?: RequestInit) => {
        if (url === '/api/car-sharing/search')
          return okJson({
            searchId,
            cars: [
              { pcId: 7, name: 'Milo', distanceKm: 1, isFavourite: true },
              { pcId: 8, name: 'Pip', distanceKm: 2 },
            ],
          });
        if (url === '/api/car-sharing/calendar') return okJson({ available: true, rides: [] });
        if (init?.method === 'POST') {
          expect(JSON.parse(String(init.body))).toEqual({
            carPcId: 7,
            from: '2029-12-10T10:00',
            until: '2029-12-10T12:00',
            message: 'Pickup at noon?',
            searchId,
          });
          if (++attempts === 1) return { ok: false, json: async () => ({ code: 'rejected' }) };
          return okJson({ status: 'requested' });
        }
        return okJson({ reservations: attempts === 2 ? [trip] : [] });
      }),
    );
    render(<CarSharingContent />);
    fireEvent.change(screen.getByLabelText('from'), { target: { value: '2029-12-10T10:00' } });
    fireEvent.change(screen.getByLabelText('until'), { target: { value: '2029-12-10T12:00' } });
    fireEvent.click(screen.getByRole('button', { name: 'search' }));
    const book = await screen.findByRole('button', { name: /request.*Milo/ });
    const tile = book.closest('li');
    fireEvent.change(screen.getByLabelText('until'), { target: { value: '2029-12-10T18:00' } });
    fireEvent.click(book);
    expect(capture).toHaveBeenCalledWith('car_sharing_booking_opened', { search_id: searchId });
    fireEvent.change(screen.getByLabelText('message'), { target: { value: 'Pickup at noon?' } });
    fireEvent.click(screen.getByRole('button', { name: 'send' }));
    expect((await screen.findByRole('alert')).textContent).toBe('rejected');
    expect(tile?.isConnected).toBe(true);
    expect((screen.getByLabelText('message') as HTMLTextAreaElement).value).toBe('Pickup at noon?');
    fireEvent.click(screen.getByRole('button', { name: 'send' }));
    expect(await screen.findByRole('link', { name: /Milo/ })).toBeTruthy();
    expect(tile?.isConnected).toBe(false);
    expect(screen.getByRole('button', { name: /request.*Pip/ })).toBeTruthy();
    expect(screen.getByRole('row', { name: /Milo/ })).toBeTruthy();
    expect(screen.getByRole('status').textContent).toContain('booking.saved');
  });

  it('offers a status check and lets the user close the dialog after a stalled request', async () => {
    const deadline = new AbortController();
    vi.spyOn(AbortSignal, 'timeout').mockReturnValueOnce(deadline.signal);
    vi.stubGlobal(
      'fetch',
      vi.fn(
        (_url: string, init?: RequestInit) =>
          new Promise((_, reject) => {
            init?.signal?.addEventListener('abort', () => reject(init.signal?.reason), { once: true });
          }),
      ),
    );
    const onComplete = vi.fn();
    render(
      <ReservationDialog
        booking={{ carPcId: 7, from: '2029-12-10T10:00', until: '2029-12-10T12:00' }}
        carName="Milo"
        range={[new Date('2029-12-10T09:00:00Z'), new Date('2029-12-10T11:00:00Z')]}
        onComplete={onComplete}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: /request.*Milo/ }));
    fireEvent.change(screen.getByLabelText('message'), { target: { value: 'Pickup at noon?' } });
    fireEvent.click(screen.getByRole('button', { name: 'send' }));
    deadline.abort(new DOMException('Deadline expired', 'TimeoutError'));

    expect(await screen.findByRole('link', { name: 'checkReservations' })).toBeTruthy();
    expect((screen.getByRole('button', { name: 'send' }) as HTMLButtonElement).disabled).toBe(true);
    expect(onComplete).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'close' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('keeps an accepted reservation after a failed cancellation and removes it once Degapp confirms', async () => {
    const pending = {
      reservationPcId: 42,
      carName: 'Milo',
      status: 'requested',
      canCancel: true,
      startsAt: '2029-12-10T09:00:00Z',
      endsAt: '2029-12-10T11:00:00Z',
    };
    const accepted = { ...pending, reservationPcId: 43, carName: 'Pip', status: 'confirmed' };
    let acceptedExists = true;
    let attempts = 0;
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string, init?: RequestInit) => {
        if (url === '/api/play-connector') return okJson({ status: 'success' });
        if (url === '/api/car-sharing/reservations?view=attention') return okJson({ reservations: [] });
        if (init?.method === 'DELETE') {
          expect(JSON.parse(String(init.body))).toEqual({
            reservationPcId: 43,
            reason: 'TRIP_NO_LONGER_NECESSARY',
            remarks: '',
          });
          if (++attempts === 1) return { ok: false, json: async () => ({ code: 'reservations_unavailable' }) };
          acceptedExists = false;
          return okJson({ status: 'cancelled' });
        }
        return okJson({ reservations: acceptedExists ? [pending, accepted] : [pending] });
      }),
    );
    render(<MyReservationsPage />);
    fireEvent.click(await screen.findByRole('button', { name: /cancel.*Pip/ }));
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'TRIP_NO_LONGER_NECESSARY' } });
    fireEvent.click(screen.getByRole('button', { name: 'confirmCancel' }));
    expect((await screen.findByRole('alert')).textContent).toBe('failed');
    expect(screen.getByText('Pip')).toBeTruthy();
    expect((screen.getByRole('combobox') as HTMLSelectElement).value).toBe('TRIP_NO_LONGER_NECESSARY');
    fireEvent.click(screen.getByRole('button', { name: 'confirmCancel' }));
    expect(await screen.findByText('cancelled')).toBeTruthy();
    expect(screen.queryByText('Pip')).toBeNull();
    expect(screen.getByText('Milo')).toBeTruthy();
  });

  it('lands owned-car accounts on My cars and lets owners open search directly', async () => {
    const fetchMock = mockFetchRoutes({
      '/api/play-connector': { status: 'success' },
      '/api/car-sharing/my-cars': { cars: [{ pcId: 7, name: 'Milo' }] },
    });
    vi.stubGlobal('fetch', fetchMock);

    const landing = render(<CarSharingPage />);
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/app/car-sharing/my-cars'));
    expect(screen.queryByRole('button', { name: 'search' })).toBeNull();

    landing.unmount();
    fetchMock.mockClear();
    replace.mockClear();
    render(<CarSharingSearchPage />);
    expect(await screen.findByRole('button', { name: 'search' })).toBeTruthy();
    expect(fetchMock.mock.calls.map(([url]) => url)).not.toContain('/api/car-sharing/my-cars');
    expect(replace).not.toHaveBeenCalled();
  });

  it('lets the user retry a failed ownership check instead of assuming they are a borrower', async () => {
    const fetchMock = mockFetchRoutes({ '/api/play-connector': { status: 'success' } });
    fetchMock.mockImplementationOnce(async () => okJson({ status: 'success' }));
    fetchMock.mockImplementationOnce(async () => ({ ok: false }));
    vi.stubGlobal('fetch', fetchMock);

    render(<CarSharingPage />);
    expect((await screen.findByRole('alert')).textContent).toBe('loadError');
    expect(screen.queryByRole('button', { name: 'search' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'retry' }));
    expect(await screen.findByRole('button', { name: 'search' })).toBeTruthy();
  });

  it('shows one car at a time and keeps the selected car when changing weeks', async () => {
    const fetchMock = vi.fn(async (url: string) => {
      if (url === '/api/play-connector') return okJson({ status: 'success' });
      if (url === '/api/car-sharing/reservations?view=incoming')
        return okJson({
          reservations: [
            {
              reservationPcId: 847734,
              carPcId: 8,
              carName: 'Pip',
              borrowerName: 'Test borrower',
              startsAt: '2026-12-10T09:00:00.000Z',
              endsAt: '2026-12-10T11:00:00.000Z',
              status: 'requested',
            },
          ],
        });
      return okJson({
        cars: [
          { pcId: 7, name: 'Milo', week: [[{ status: 'ownConfirmed', startSlot: 0, endSlot: 8 }], [], [], [], [], [], []] },
          { pcId: 8, name: 'Pip', week: null },
        ],
      });
    });
    vi.stubGlobal('fetch', fetchMock);
    render(<MyCarsPage />);

    expect(await screen.findByRole('button', { name: 'ownConfirmed · 7:00–9:00' })).toBeTruthy();
    const inbox = await screen.findByRole('region', { name: 'reservations.incoming' });
    const review = await within(inbox).findByRole('button', { name: /review.*Pip/ });
    expect(within(inbox).getByText('Test borrower')).toBeTruthy();
    expect(
      inbox.compareDocumentPosition(screen.getByRole('region', { name: 'myCars.calendar' })) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(within(inbox).queryByRole('button', { name: /cancel/ })).toBeNull();
    const chooser = screen.getByRole('combobox', { name: 'myCars.car' });
    expect(screen.queryByText('myCars.calendarError')).toBeNull();
    fireEvent.change(chooser, { target: { value: '8' } });
    expect(screen.getByText('myCars.calendarError')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'ownConfirmed · 7:00–9:00' })).toBeNull();
    const first = fetchMock.mock.calls.find(([url]) => url.includes('?week='))?.[0].split('=')[1];
    expect(first).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'myCars.nextWeek' }));
    const next = new Date(`${first}T00:00:00Z`);
    next.setUTCDate(next.getUTCDate() + 7);
    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(`/api/car-sharing/my-cars?week=${next.toISOString().slice(0, 10)}`, expect.any(Object)),
    );
    expect(await screen.findByText('myCars.calendarError')).toBeTruthy();
    expect((chooser as HTMLSelectElement).value).toBe('8');
    expect(within(inbox).getByRole('button', { name: /review.*Pip/ })).toBe(review);
  });

  it('lets the owner decline in the app, keeps the request on failure and removes it after confirmation', async () => {
    let calls = 0;
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string, init?: RequestInit) => {
        if (url === '/api/play-connector') return okJson({ status: 'success' });
        if (url.startsWith('/api/car-sharing/my-cars')) return okJson({ cars: [] });
        if (init?.method === 'PATCH') {
          expect(JSON.parse(String(init.body))).toEqual({
            reservationPcId: 42,
            decision: 'declined',
            reason: 'OWNER_REFUSED_CAR_FAILURE',
            remarks: 'The car is at the garage.',
          });
          if (++calls === 1) return { ok: false, json: async () => ({ code: 'rejected' }) };
          return okJson({ status: 'declined' });
        }
        return okJson({
          reservations:
            calls === 2
              ? []
              : [
                  {
                    reservationPcId: 42,
                    carPcId: 7,
                    carName: 'Milo',
                    borrowerName: 'Borrower',
                    status: 'requested',
                    startsAt: '2026-12-10T09:00:00.000Z',
                    endsAt: '2026-12-10T11:00:00.000Z',
                  },
                ],
        });
      }),
    );
    render(<MyCarsPage />);
    fireEvent.click(await screen.findByRole('button', { name: /review.*Milo/ }));
    const dialog = within(screen.getByRole('dialog'));
    fireEvent.click(dialog.getByRole('radio', { name: 'decline' }));
    expect((dialog.getByRole('button', { name: 'confirmDecline' }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(dialog.getByRole('combobox'), { target: { value: 'OWNER_REFUSED_CAR_FAILURE' } });
    fireEvent.change(dialog.getByRole('textbox'), { target: { value: 'The car is at the garage.' } });
    fireEvent.click(dialog.getByRole('button', { name: 'confirmDecline' }));
    expect((await dialog.findByRole('alert')).textContent).toBe('rejected');
    expect((dialog.getByRole('textbox') as HTMLTextAreaElement).value).toBe('The car is at the garage.');
    fireEvent.click(dialog.getByRole('button', { name: 'confirmDecline' }));
    expect(await screen.findByText('declined')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /review.*Milo/ })).toBeNull();
  });

  it.each([
    ['title', CarSharingSearchPage],
    ['reservations.title', MyReservationsPage],
    ['myCars.title', MyCarsPage],
  ])('shows the same navigation with %s marked current', async (active, Page) => {
    vi.stubGlobal('fetch', mockFetchRoutes({ '/api/play-connector': { status: 'success' } }));
    render(<Page />);

    const nav = await screen.findByRole('navigation', { name: 'title' });
    const links = within(nav).getAllByRole('link');
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/app/car-sharing/search',
      '/app/car-sharing/reservations',
      '/app/car-sharing/my-cars',
    ]);
    expect(links.filter((link) => link.getAttribute('aria-current') === 'page')).toEqual([within(nav).getByRole('link', { name: active })]);
  });

  it('sends a visitor without a working Degapp connection back to the dashboard', async () => {
    vi.stubGlobal('fetch', mockFetchRoutes({ '/api/play-connector': { status: 'missing' } }));

    render(<CarSharingPage />);

    await waitFor(() => {
      expect(replace).toHaveBeenCalledWith('/app/dashboard');
    });
    expect(screen.queryByRole('heading', { name: 'title' })).toBeNull();
  });

  it('lists available cars and favourites as tiles while keeping unavailable nearby cars in the grid', async () => {
    vi.stubGlobal(
      'fetch',
      mockFetchRoutes({
        '/api/play-connector': { status: 'success' },
        '/api/car-sharing/search': {
          cars: [
            {
              id: '550e8400-e29b-41d4-a716-446655440010',
              pcId: 1793,
              name: 'Near car',
              distanceKm: 1.7,
              isAvailable: null,
              isFavourite: true,
              brandModel: 'Renault Captur',
              year: 2019,
              fuel: 'Benzine',
              features: ['gps'],
            },
            {
              id: '550e8400-e29b-41d4-a716-446655440011',
              pcId: 1794,
              name: 'Busy car',
              distanceKm: 1.9,
              isAvailable: false,
              isFavourite: false,
              brandModel: 'Opel Zafira',
              features: [],
            },
          ],
        },
        '/api/car-sharing/calendar': { available: true, rides: [] },
      }),
    );

    render(<CarSharingPage />);

    fireEvent.click(await screen.findByRole('button', { name: 'search' }));

    expect(await screen.findAllByText('Near car')).toHaveLength(2);
    expect(screen.getAllByText('Busy car')).toHaveLength(1);
    expect(screen.queryByText('Opel Zafira')).toBeNull();
    expect(screen.getByText('Renault Captur')).toBeTruthy();
    expect(screen.queryByText('gps')).toBeNull();
    expect(screen.getByText('1.7 km')).toBeTruthy();
    expect(screen.getByText('availabilityUnknown')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /request.*Near car/ })).toBeNull();
    expect(screen.getAllByLabelText('favourite')).toHaveLength(2);
    expect(screen.getByAltText('Near car').getAttribute('src')).toBe('/api/car-sharing/cars/1793/picture');
  });

  it('keeps the list and skips the grid when the car calendar is not intervals', async () => {
    vi.stubGlobal(
      'fetch',
      mockFetchRoutes({
        '/api/play-connector': { status: 'success' },
        '/api/car-sharing/search': {
          cars: [{ id: '550e8400-e29b-41d4-a716-446655440010', pcId: 1793, name: 'Near car', distanceKm: 1.7 }],
        },
        '/api/car-sharing/calendar': { available: false, rides: [] },
      }),
    );

    render(<CarSharingPage />);
    fireEvent.click(await screen.findByRole('button', { name: 'search' }));

    expect(await screen.findByText('weekUnavailable')).toBeTruthy();
    expect(screen.queryByRole('table')).toBeNull();
  });

  it('shows personal rides for the submitted calendar window even when the car search is empty', async () => {
    const url =
      '/api/car-sharing/reservations?' +
      new URLSearchParams({
        view: 'calendar',
        from: '2026-11-30T23:00:00.000Z',
        until: '2026-12-04T23:00:00.000Z',
      });
    const ride = {
      carName: 'Booked car',
      reservationPcId: 12,
      status: 'confirmed',
      startsAt: '2026-11-30T20:00:00Z',
      endsAt: '2026-12-01T10:00:00Z',
    };
    vi.stubGlobal(
      'fetch',
      mockFetchRoutes({
        '/api/car-sharing/search': { cars: [] },
        [url]: { reservations: [ride] },
      }),
    );
    render(<CarSharingContent />);
    fireEvent.change(screen.getByLabelText('from'), { target: { value: '2026-12-02T10:00' } });
    fireEvent.change(screen.getByLabelText('until'), { target: { value: '2026-12-03T18:00' } });
    fireEvent.click(screen.getByRole('button', { name: 'search' }));
    expect(await screen.findByText('Booked car')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('from'), { target: { value: '2026-12-06T10:00' } });
    expect(screen.getByText('Booked car')).toBeTruthy();
  });

  it('asks for a week of the ten nearest cars', async () => {
    const cars = Array.from({ length: 11 }, (_, index) => ({
      id: `550e8400-e29b-41d4-a716-4466554400${index.toString(16).padStart(2, '0')}`,
      pcId: index + 1,
      name: `Car ${index + 1}`,
      distanceKm: index + 1,
    }));
    const fetchMock = mockFetchRoutes({
      '/api/play-connector': { status: 'success' },
      '/api/car-sharing/search': { cars },
      '/api/car-sharing/calendar': { available: true, rides: [] },
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<CarSharingPage />);
    fireEvent.click(await screen.findByRole('button', { name: 'search' }));

    const table = await screen.findByRole('table');
    const calendarCall = fetchMock.mock.calls.find(([input]) => input === '/api/car-sharing/calendar');
    const calendarBody = JSON.parse(String(calendarCall?.[1]?.body)) as { pcIds: number[] };
    expect(calendarBody.pcIds).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(screen.getAllByRole('row')).toHaveLength(11);
    expect(table.textContent).not.toContain('Car 11');
    expect(screen.getByText('Car 11')).toBeTruthy();
  });
});
