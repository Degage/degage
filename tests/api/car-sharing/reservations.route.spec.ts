import { afterEach, beforeEach, expect, it, vi } from 'vitest';

vi.mock('@/auth', () => ({ auth: { api: { getSession: vi.fn() } } }));
vi.mock('next/headers', () => ({
  headers: vi.fn().mockResolvedValue(new Headers()),
  cookies: vi.fn().mockResolvedValue({ get: () => undefined }),
}));
vi.mock('next/server', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/server')>()),
  after: vi.fn(),
}));
vi.mock('@/storage/user/user.read', () => ({ dbUserReadPcId: vi.fn(async () => null) }));
vi.mock('@/actions/play-connector/get-session-cookie', () => ({
  getPlaySessionCookie: vi.fn().mockResolvedValue({ cookieHeader: 'member-session' }),
}));
vi.mock('@/integrations/posthog', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/integrations/posthog')>()),
  captureEvent: vi.fn(),
  flushPostHogEvents: vi.fn().mockResolvedValue(undefined),
}));

import { after } from 'next/server';
import { DELETE, GET, PATCH, POST } from '@/api/car-sharing/reservations/route';
import { auth } from '@/auth';
import { getPlaySessionCookie } from '@/actions/play-connector/get-session-cookie';
import { captureEvent, flushPostHogEvents } from '@/integrations/posthog';

const booking = {
  carPcId: 7,
  from: '2026-12-10T10:00',
  until: '2026-12-10T12:00',
  message: 'Where can I pick up the key?',
  searchId: '23dJ8aK62nDdAbcjvD2_a',
};
const cancellation = { reservationPcId: 42, reason: 'TRIP_NO_LONGER_NECESSARY', remarks: 'Private cancellation note' };

const request = (method: 'POST' | 'DELETE' | 'PATCH', body: unknown, contentType = 'application/json') =>
  new Request('http://localhost/api/car-sharing/reservations', {
    method,
    headers: { 'Content-Type': contentType },
    body: JSON.stringify(body),
  }) as Parameters<typeof POST>[0];

const tripRow = `<tr><td><a href="/cars/view?id=7">Milo</a></td><td>do 10 dec 2026 10:00</td>
  <td>do 10 dec 2026 12:00</td><td><a href="/profile/byid?userId=123">Borrower</a></td>
  <td><a href="/trip?id=42">Trip</a></td></tr>`;

const profileResponse = () => new Response('<a href="/profile/edit?userId=123">Edit my profile</a>');
const tripsResponse = (hasTrip: boolean) =>
  new Response(`<table id="dataTables-trips"><tbody>${hasTrip ? tripRow : ''}</tbody></table><p id="pagination" name="1,1"></p>`);

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-12-07T10:00:00Z'));
  vi.mocked(auth.api.getSession).mockResolvedValue({ user: { id: 'member' }, session: {} } as never);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
  vi.restoreAllMocks();
});

it('lists the member’s rides awaiting details or corrections, newest first, across pages', async () => {
  const rows = (days: number[], borrowerPcId = 123) =>
    days.map(
      (day) => `<tr><td><a href="/cars/view?id=7">Milo</a></td><td>di 0${day} dec 2026 10:00</td>
       <td>di 0${day} dec 2026 12:00</td><td><a href="/profile/byid?userId=${borrowerPcId}">Borrower</a></td>
       <td><a href="/trip?id=${day}">Trip</a></td></tr>`,
    );
  vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
    const { pathname, searchParams } = new URL(url);
    expect(new Headers(init?.headers).get('cookie')).toBe('member-session');
    if (pathname === '/profile') return profileResponse();
    expect(pathname).toBe('/trips/page');
    const filter = searchParams.get('filter');
    const results = {
      'status=REQUEST_DETAILS': rows([7, 6, 5, 3, 2, 1]),
      'status=DETAILS_REJECTED': [...rows([8], 456), ...rows([4, 3])],
    };
    if (filter !== 'status=REQUEST_DETAILS' && filter !== 'status=DETAILS_REJECTED') throw new Error('Unexpected ride status filter');
    return new Response(`<table id="dataTables-trips"><tbody>${results[filter].join('')}</tbody></table><p id="pagination" name="1,1"></p>`);
  });
  const attention = (page: number) =>
    GET(new Request(`http://localhost/api/car-sharing/reservations?view=attention&page=${page}`) as Parameters<typeof GET>[0]);

  const first = await attention(1);
  expect(first.status).toBe(200);
  expect(first.headers.get('Cache-Control')).toBe('private, no-store');
  const { reservations, hasMore } = await first.json();
  expect(reservations.map((ride: { reservationPcId: number; status: string }) => [ride.reservationPcId, ride.status])).toEqual([
    [7, 'awaitingDetails'],
    [6, 'awaitingDetails'],
    [5, 'awaitingDetails'],
    [4, 'detailsRejected'],
    [3, 'detailsRejected'],
    [2, 'awaitingDetails'],
  ]);
  expect(hasMore).toBe(true);
  expect(await (await attention(2)).json()).toMatchObject({
    reservations: [{ reservationPcId: 1, status: 'awaitingDetails' }],
    hasMore: false,
  });
});

it('lists only reviewable pending requests on owned cars, even after an upstream page of outgoing requests', async () => {
  const ride = (id: number, carId: number, action: string) =>
    `<tr><td><a href="/cars/view?id=${carId}">Milo</a></td><td>do 10 dec 2026 10:00</td>
      <td>do 10 dec 2026 12:00</td><td><a href="/profile/byid?userId=123">Borrower</a></td>
      <td><a href="/trip?id=${id}">Trip</a><a href="${action}">Action</a></td></tr>`;
  vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
    const { pathname, searchParams } = new URL(url);
    expect(new Headers(init?.headers).get('cookie')).toBe('member-session');
    if (pathname === '/cars') {
      return new Response(`<div id="resultsTable"><table id="dataTables-cars"><tbody><tr>
        <td><a href="/dashboard/mijn_auto/7">Dashboard</a></td><td><a href="/cars/view?id=7">Milo</a></td>
      </tr></tbody></table></div>`);
    }
    expect(pathname).toBe('/trips/page');
    expect(searchParams.get('filter')).toBe('status=REQUEST');
    const rows =
      searchParams.get('page') === '1'
        ? ride(99, 8, '/reservation/aor?id=99') + ride(98, 7, '/reservation/reminder?id=98')
        : ride(97, 7, '/reservation/aor?id=96') + ride(42, 7, '/reservation/aor?id=42');
    return new Response(`<table id="dataTables-trips"><tbody>${rows}</tbody></table><p id="pagination" name="4,2"></p>`);
  });

  const response = await GET(new Request('http://localhost/api/car-sharing/reservations?view=incoming') as Parameters<typeof GET>[0]);
  expect(response.status).toBe(200);
  expect(response.headers.get('Cache-Control')).toBe('private, no-store');
  expect(await response.json()).toEqual({
    reservations: [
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
    hasMore: false,
  });
});

const decisionForm = `<form method="POST" action="/reservation/aor?id=42">
  <select name="rejectReason"><option value=""></option>
    <option value="OWNER_REFUSED_CAR_FAILURE">Mechanical problem</option>
  </select><textarea name="remarks"></textarea>
  <button type="submit" name="status" value="ACCEPTED">Accept</button>
  <button type="submit" name="status" value="REFUSED">Decline</button>
</form>`;

it.each([
  { decision: 'accepted', upstreamStatus: 'ACCEPTED', reason: '', resultLabel: 'Aanvraag goedgekeurd' },
  { decision: 'declined', upstreamStatus: 'REFUSED', reason: 'OWNER_REFUSED_CAR_FAILURE', resultLabel: 'Aanvraag geweigerd' },
])(
  'submits and verifies a request that was $decision, and handles a repeated decision',
  async ({ decision, upstreamStatus, reason, resultLabel }) => {
    let reviewed = false;
    const upstream = vi.fn(async (url: string, init?: RequestInit) => {
      const { pathname, searchParams } = new URL(url);
      expect(new Headers(init?.headers).get('cookie')).toBe('member-session');
      if (pathname === '/cars') return ownedCarsResponse(7);
      expect(searchParams.get('id')).toBe('42');
      if (pathname === '/trip') {
        return decisionTripResponse(reviewed ? resultLabel : 'Wachten op goedkeuring', !reviewed);
      }
      expect(pathname).toBe('/reservation/aor');
      if (init?.method !== 'POST') return new Response(decisionForm);
      expect(Object.fromEntries(init.body as URLSearchParams)).toEqual({ status: upstreamStatus, rejectReason: reason, remarks: 'Message' });
      reviewed = true;
      return new Response(null, { status: 303, headers: { Location: '/trips' } });
    });
    vi.stubGlobal('fetch', upstream);
    const input = { reservationPcId: 42, decision, remarks: 'Message', ...(reason && { reason }) };
    const response = await PATCH(request('PATCH', input));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: decision });
    const repeat = await PATCH(request('PATCH', { ...input, remarks: 'Updated pickup instructions' }));
    expect(await repeat.json()).toEqual({ status: decision, alreadyApplied: true });
    expect(upstream.mock.calls.filter(([, init]) => init?.method === 'POST')).toHaveLength(1);
  },
);

it.each([
  { ownedCar: 8, expected: 409, code: 'unavailable', submits: false },
  { ownedCar: 7, expected: 502, code: 'unverified', submits: true },
])('checks ownership and requires status confirmation ($code)', async ({ ownedCar, expected, code, submits }) => {
  const upstream = vi.fn(async (url: string, init?: RequestInit) => {
    const { pathname } = new URL(url);
    if (pathname === '/cars') return ownedCarsResponse(ownedCar);
    if (pathname === '/trip') return decisionTripResponse('Wachten op goedkeuring', true);
    expect(pathname).toBe('/reservation/aor');
    return init?.method === 'POST' ? new Response(null, { status: 303 }) : new Response(decisionForm);
  });
  vi.stubGlobal('fetch', upstream);
  const response = await PATCH(request('PATCH', { reservationPcId: 42, decision: 'accepted', remarks: '' }));
  expect(response.status).toBe(expected);
  expect(await response.json()).toEqual({ code });
  expect(upstream.mock.calls.some(([, init]) => init?.method === 'POST')).toBe(submits);
});

function ownedCarsResponse(id: number) {
  return new Response(`<div id="resultsTable"><table id="dataTables-cars"><tbody><tr>
    <td><a href="/dashboard/mijn_auto/${id}">Dashboard</a></td><td><a href="/cars/view?id=${id}">Milo</a></td>
  </tr></tbody></table></div>`);
}

function decisionTripResponse(status: string, pending: boolean) {
  return new Response(`<h4>Eigenaar</h4><dl><dt>Auto</dt><dd><a href="/cars/view?id=7">Milo</a></dd>
    <dt>Status</dt><dd>${status}</dd></dl>${pending ? '<a href="/reservation/aor?id=42">Review</a>' : ''}`);
}

it('submits the car, Brussels-local search times and message, and verifies the request in the member’s trips', async () => {
  let requested = false;
  const upstream = vi.fn(async (url: string, init?: RequestInit) => {
    const { pathname, searchParams } = new URL(url);
    if (pathname === '/profile') return profileResponse();
    if (pathname === '/trips/page') return tripsResponse(requested && searchParams.get('filter') === 'status=REQUEST');
    expect(pathname).toBe('/reservation/create');
    expect(searchParams.get('carId')).toBe('7');
    if (init?.method !== 'POST') {
      expect(searchParams.get('from')).toBe('2026-12-10 10:00');
      expect(searchParams.get('until')).toBe('2026-12-10 12:00');
      return new Response('<form method="POST" action="/reservation/create?carId=7"></form>');
    }
    expect(init.redirect).toBe('manual');
    expect(new Headers(init.headers).get('cookie')).toBe('member-session');
    expect(Object.fromEntries(init.body as URLSearchParams)).toEqual({
      name: '',
      from: '2026-12-10 10:00',
      until: '2026-12-10 12:00',
      message: booking.message,
    });
    requested = true;
    return new Response(null, { status: 303, headers: { Location: '/trips' } });
  });
  vi.stubGlobal('fetch', upstream);

  const pendingFlush = Promise.withResolvers<void>();
  vi.mocked(flushPostHogEvents).mockReturnValueOnce(pendingFlush.promise);
  const response = await POST(request('POST', booking));
  expect(response.status).toBe(201);
  expect(await response.json()).toEqual({ status: 'requested' });
  expect(getPlaySessionCookie).toHaveBeenCalledWith('member');
  expect(flushPostHogEvents).not.toHaveBeenCalled();
  const flushAfterResponse = vi.mocked(after).mock.calls[0][0];
  if (typeof flushAfterResponse !== 'function') throw new Error('Expected a scheduled telemetry flush');
  const flushing = flushAfterResponse();
  expect(flushPostHogEvents).toHaveBeenCalledOnce();
  pendingFlush.resolve();
  await flushing;

  // Retrying the same period reuses the visible upstream request.
  expect((await POST(request('POST', booking))).status).toBe(201);
  expect(upstream.mock.calls.filter(([, init]) => init?.method === 'POST')).toHaveLength(1);
  expect(vi.mocked(captureEvent).mock.calls).toEqual([
    ['car_sharing_reservation', { search_id: booking.searchId, outcome: 'requested' }],
    ['car_sharing_reservation', { search_id: booking.searchId, outcome: 'already_exists' }],
  ]);
});

it.each([
  { outcome: 'validation rejection', upstreamStatus: 422, status: 422, code: 'rejected' },
  { outcome: 'successful redirect without a reservation', upstreamStatus: 303, status: 502, code: 'unverified' },
  { outcome: 'submission timeout', upstreamStatus: null, status: 502, code: 'unverified' },
])('reports $outcome as $code', async ({ upstreamStatus, status, code }) => {
  const deadline = new AbortController();
  vi.spyOn(AbortSignal, 'timeout').mockReturnValueOnce(deadline.signal);
  let submittedWithSignal: AbortSignal | null | undefined;
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: RequestInit) => {
      if (new URL(url).pathname === '/profile') return profileResponse();
      if (new URL(url).pathname === '/trips/page') return tripsResponse(false);
      if (init?.method !== 'POST') return new Response('<form method="POST" action="/reservation/create?carId=7"></form>');
      submittedWithSignal = init.signal;
      if (upstreamStatus !== null) return new Response(null, { status: upstreamStatus, headers: { Location: '/trips' } });
      deadline.abort(new DOMException('Deadline expired', 'TimeoutError'));
      init.signal?.throwIfAborted();
      throw new Error('Expected the request to use the reservation deadline');
    }),
  );
  const response = await POST(request('POST', booking));
  expect(response.status).toBe(status);
  expect(await response.json()).toEqual({ code });
  expect(submittedWithSignal).toBe(deadline.signal);
  expect(captureEvent).toHaveBeenCalledWith('car_sharing_reservation', { search_id: booking.searchId, outcome: code });
});

it.each([
  ['REQUEST', 'Status', 'Aanvraag geannuleerd'],
  ['ACCEPTED', 'Statut', 'Réservation annulée'],
])('cancels the member’s %s reservation using the early form and verifies the updated status', async (filter, label, after) => {
  let active = true;
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: RequestInit) => {
      const { pathname, searchParams } = new URL(url);
      if (pathname === '/profile') return profileResponse();
      if (pathname === '/trips/page') return tripsResponse(active && searchParams.get('filter') === `status=${filter}`);
      if (pathname === '/trip')
        return new Response(active ? '<a href="/reservation/cancel?id=42">Cancel</a>' : `<dl><dt>${label}</dt><dd>${after}</dd></dl>`);
      expect(pathname).toBe('/reservation/cancelearly');
      expect(searchParams.get('id')).toBe('42');
      if (init?.method !== 'POST')
        return new Response(`
      <form method="POST" action="/reservation/cancelearly?id=42">
        <select name="cancelReason"><option value="USER_EARLY_CANCEL_TRIP_NO_LONGER_NECESSARY">Unused</option></select>
      </form>`);
      expect(Object.fromEntries(init.body as URLSearchParams)).toEqual({
        cancelReason: 'USER_EARLY_CANCEL_TRIP_NO_LONGER_NECESSARY',
        remarks: cancellation.remarks,
      });
      active = false;
      return new Response(null, { status: 303, headers: { Location: '/trip?id=42' } });
    }),
  );
  const response = await DELETE(request('DELETE', cancellation));
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ status: 'cancelled' });
  expect(captureEvent).toHaveBeenCalledWith('car_sharing_cancellation', { reason: cancellation.reason, outcome: 'cancelled' });
});

it('does not cancel someone else’s trip or follow a redirect to a different cancellation flow', async () => {
  const upstream = vi.fn(async (url: string, init?: RequestInit) => {
    const { pathname, searchParams } = new URL(url);
    if (pathname === '/profile') return profileResponse();
    if (pathname === '/trips/page') return tripsResponse(searchParams.get('filter') === 'status=ACCEPTED');
    if (pathname === '/trip') return new Response('<a href="/reservation/cancel?id=42">Cancel</a>');
    expect(pathname).toBe('/reservation/cancelearly');
    expect(init?.method).toBe('GET');
    expect(init?.redirect).toBe('manual');
    return new Response(null, { status: 303, headers: { Location: '/reservation/cancel?id=42' } });
  });
  vi.stubGlobal('fetch', upstream);
  expect((await DELETE(request('DELETE', { ...cancellation, reservationPcId: 100 }))).status).toBe(409);
  expect(upstream.mock.calls.map(([url]) => new URL(url).pathname)).not.toContain('/trip');
  expect((await DELETE(request('DELETE', cancellation))).status).toBe(409);
  expect(upstream.mock.calls.every(([, init]) => init?.method !== 'POST')).toBe(true);
});

it('requires a session, JSON, and an explanation for the Other cancellation reason', async () => {
  vi.mocked(auth.api.getSession).mockResolvedValueOnce(null);
  expect((await POST(request('POST', booking))).status).toBe(401);
  expect((await POST(request('POST', booking, 'text/plain'))).status).toBe(415);
  expect((await DELETE(request('DELETE', { ...cancellation, reason: 'OTHER', remarks: '' }))).status).toBe(400);
  expect(getPlaySessionCookie).not.toHaveBeenCalled();
});
