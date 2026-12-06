import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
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

import MyReservationsPage from '@/app/car-sharing/reservations/page';
import CarSharingPage, { CarSharingContent } from '@/app/car-sharing/page';

const okJson = (body: unknown) => ({
  ok: true,
  json: async () => body,
});

const mockFetchRoutes = (routes: Record<string, unknown>) =>
  vi.fn<(input: RequestInfo | URL, init?: RequestInit) => Promise<unknown>>(async (input) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    if (url in routes) return okJson(routes[url]);
    return okJson({ reservations: [] });
  });

describe('CarSharingContent', () => {
  afterEach(() => {
    cleanup();
    replace.mockClear();
    vi.unstubAllGlobals();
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
    expect(screen.getByText('Pickup note')).toBeTruthy();
    const call = screen.getByRole('link', { name: 'callOwner' });
    const email = screen.getByRole('link', { name: 'emailCar' });
    expect(call.getAttribute('href')).toBe('tel:+32123');
    expect(email.getAttribute('href')).toBe('mailto:milo@degage.be');
    for (const contact of [call, email]) expect(contact.closest('.ph-no-capture')).not.toBeNull();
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
              isAvailable: false,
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
    expect(screen.getByText('unavailable')).toBeTruthy();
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
