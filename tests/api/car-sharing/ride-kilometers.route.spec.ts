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
vi.mock('@/integrations/posthog', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/integrations/posthog')>()),
  captureEvent: vi.fn(),
}));
vi.mock('@/actions/feature-flag/read', () => ({ isFeatureFlagEnabled: vi.fn() }));
vi.mock('@/storage/user/user.read', () => ({ dbUserReadPcId: vi.fn(async () => null) }));
vi.mock('@/actions/play-connector/get-session-cookie', () => ({
  getPlaySessionCookie: vi.fn().mockResolvedValue({ cookieHeader: 'member-session' }),
}));

import { isFeatureFlagEnabled } from '@/actions/feature-flag/read';
import { GET as listReservations } from '@/api/car-sharing/reservations/route';
import { GET, POST } from '@/api/car-sharing/reservations/[id]/kilometers/route';
import { auth } from '@/auth';
import { estimateRideCost } from '@/domain/ride-tariff';
import { captureEvent } from '@/integrations/posthog';

const endpoint = 'http://localhost/api/car-sharing/reservations/42/kilometers';
const routeContext = { params: Promise.resolve({ id: '42' }) };
const save = {
  context: 'borrowed',
  mode: 'new',
  previous: { startKm: null, endKm: null },
  noDamage: true,
  readings: { startKm: 10000, endKm: 10250 },
};
const newRideWrite = {
  path: '/trip/new',
  fields: { startKm: '10000', endKm: '10250', damaged: 'false', amount: '', km: '0', fuelAmount: '' },
};

function openForm(context: string) {
  return GET(new Request(`${endpoint}?context=${context}`) as Parameters<typeof GET>[0], routeContext);
}

function saveReadings(body: unknown) {
  return POST(
    new Request(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }) as Parameters<
      typeof POST
    >[0],
    routeContext,
  );
}

function legacyRide({
  ownedCarIds = [],
  borrower = 123,
  correction = false,
  confirm = true,
}: { ownedCarIds?: number[]; borrower?: number; correction?: boolean; confirm?: boolean } = {}) {
  const writes: { path: string; fields: Record<string, string> }[] = [];
  let recorded = false;
  function row(car: number, id: number, borrowerId: number) {
    return `<tr><td><a href="/cars/view?id=${car}">Milo</a></td><td>di 01 dec 2026 10:00</td>
      <td>di 01 dec 2026 12:00</td><td><a href="/profile/byid?userId=${borrowerId}">Borrower</a></td>
      <td><a href="/trip?id=${id}">Trip</a><a href="/trip/edit?id=${id}">Edit</a></td></tr>`;
  }
  const fetchLegacy = vi.fn(async (url: string, init?: RequestInit) => {
    const { pathname, searchParams } = new URL(url);
    if (init?.method === 'POST' && (pathname === '/trip/new' || pathname === '/trip/edit')) {
      writes.push({ path: pathname, fields: Object.fromEntries(init.body as URLSearchParams) });
      if (confirm) recorded = true;
      return new Response(null, { status: 303, headers: { Location: '/trip?id=42' } });
    }
    if (pathname === '/profile') return new Response('<a href="/profile/edit?userId=123">Edit my profile</a>');
    if (pathname === '/cars') {
      const cars = ownedCarIds
        .map((id) => `<tr><td><a href="/dashboard/mijn_auto/${id}">Dashboard</a><a href="/cars/view?id=${id}">Car ${id}</a></td></tr>`)
        .join('');
      return new Response(`<div id="resultsTable"><table id="dataTables-cars"><tbody>${cars}</tbody></table></div>`);
    }
    if (pathname === '/cars/view') {
      return new Response(`<table>
       <tr><td>1-100&nbsp;km:</td><td>0.44&nbsp;€/km</td></tr>
       <tr><td>101-200&nbsp;km:</td><td>0.40&nbsp;€/km</td></tr>
       <tr><td>201+&nbsp;km:</td><td>0.36&nbsp;€/km</td></tr></table>`);
    }
    if (pathname === '/trips/page') {
      const statuses = searchParams
        .get('filter')
        ?.replace(/^status=/, '')
        .split('|');
      const status = recorded ? 'DETAILS_PROVIDED' : correction ? 'DETAILS_REJECTED' : 'REQUEST_DETAILS';
      const rows = statuses?.includes(status) ? row(7, 42, borrower) + row(8, 43, 456) : '';
      return new Response(`<table id="dataTables-trips"><tbody>${rows}</tbody></table><p id="pagination" name="2,1"></p>`);
    }
    if (pathname === '/trip/edit') {
      const path = correction ? '/trip/edit' : '/trip/new';
      return new Response(`<form action="${path}?id=42" method="POST" ${correction ? '' : 'enctype="multipart/form-data"'}>
        <input type="number" name="startKm" value="${correction ? 10000 : 0}">
        <input type="number" name="endKm" value="${correction ? 10240 : 0}">
        ${correction ? '' : '<input type="radio" name="damaged" value="false" checked>'}</form>`);
    }
    if (pathname === '/trip') {
      const readings = recorded ? '10000 — 10250 (250 km)' : correction ? '10000 — 10240 (240 km)' : null;
      return new Response(`<dl><dt>Status</dt><dd>${recorded ? 'Ritdetails ingegeven' : 'Wachten op ritdetails'}</dd>
        ${readings ? `<dt>kilometerstanden</dt><dd>${readings}</dd>` : ''}
        </dl>`);
    }
    throw new Error(`Unexpected fixture request: ${pathname}`);
  });
  vi.stubGlobal('fetch', fetchLegacy);
  return { writes, fetchLegacy };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-12-10T10:00:00Z'));
  vi.mocked(auth.api.getSession).mockResolvedValue({ user: { id: 'member' }, session: {} } as never);
  vi.mocked(isFeatureFlagEnabled).mockResolvedValue(true);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

it('registers a borrower’s readings and returns the saved distance inputs and published tariff for the past ride', async () => {
  const { writes } = legacyRide();
  const form = await openForm('borrowed');
  expect(await form.json()).toMatchObject({ mode: 'new', startKm: null, endKm: null, tariff: [44, 40, 36] });
  expect(await (await saveReadings(save)).json()).toEqual({ status: 'saved' });
  expect(writes).toEqual([newRideWrite]);
  expect(captureEvent).toHaveBeenCalledExactlyOnceWith('car_sharing_kilometers_saved');

  const recorded = await openForm('recorded');
  expect(recorded.headers.get('Cache-Control')).toBe('private, no-store');
  expect(await recorded.json()).toEqual({ mode: 'recorded', startKm: 10000, endKm: 10250, tariff: [44, 40, 36] });
});

it('lets an owner correct a borrower’s readings for their own car and limits their list to owned cars', async () => {
  const { writes } = legacyRide({ ownedCarIds: [7], borrower: 456, correction: true });
  const list = await listReservations(
    new Request('http://localhost/api/car-sharing/reservations?view=owned-attention') as Parameters<typeof listReservations>[0],
  );
  expect((await list.json()).reservations.map((ride: { reservationPcId: number }) => ride.reservationPcId)).toEqual([42]);
  expect(await (await openForm('owned')).json()).toMatchObject({ mode: 'edit', startKm: 10000, endKm: 10240, tariff: null });
  const response = await saveReadings({
    ...save,
    context: 'owned',
    mode: 'edit',
    previous: { startKm: 10000, endKm: 10240 },
    noDamage: false,
  });
  expect(response.status).toBe(200);
  expect(writes).toEqual([{ path: '/trip/edit', fields: { startKm: '10000', endKm: '10250' } }]);
});

it('denies a save after the owner loses access to the target car while still owning another car', async () => {
  const ownedCarIds = [7, 8];
  const { fetchLegacy } = legacyRide({ ownedCarIds, borrower: 456 });
  expect((await openForm('owned')).status).toBe(200);
  ownedCarIds.shift();
  fetchLegacy.mockClear();

  expect((await openForm('borrowed')).status).toBe(404);
  expect((await saveReadings({ ...save, context: 'owned' })).status).toBe(409);
  expect(fetchLegacy.mock.calls.some(([url]) => /^\/trip(?:\/|$)/.test(new URL(url).pathname))).toBe(false);
});

it('lets the owner register new readings for someone else without changing who borrowed the car', async () => {
  const { writes } = legacyRide({ ownedCarIds: [7], borrower: 456 });
  expect((await saveReadings({ ...save, context: 'owned' })).status).toBe(200);
  expect(writes).toEqual([newRideWrite]);
  expect((await openForm('recorded')).status).toBe(404);
});

it('keeps new ride details and writes behind the car-sharing feature flag', async () => {
  const { fetchLegacy } = legacyRide();
  vi.mocked(isFeatureFlagEnabled).mockResolvedValue(false);
  expect((await openForm('borrowed')).status).toBe(404);
  expect((await saveReadings(save)).status).toBe(404);
  expect(fetchLegacy).not.toHaveBeenCalled();
});

it('rejects invalid readings and outdated forms before a Degapp write', async () => {
  const { writes } = legacyRide();
  expect((await saveReadings({ ...save, readings: { startKm: 10001, endKm: 10000 } })).status).toBe(400);
  expect((await saveReadings({ ...save, previous: { startKm: 9999, endKm: null } })).status).toBe(409);
  expect(writes).toHaveLength(0);
});

it('reports an unconfirmed save even when Degapp redirects after submission', async () => {
  const { writes } = legacyRide({ confirm: false });
  const response = await saveReadings(save);
  expect(response.status).toBe(502);
  expect(await response.json()).toEqual({ code: 'unverified' });
  expect(writes).toHaveLength(1);
  expect(captureEvent).not.toHaveBeenCalled();
});

it('uses each kilometer tier only for the distance in that tier', () => {
  const tariff: [number, number, number] = [44, 40, 36];
  expect([0, 100, 101, 200, 201, 250].map((km) => estimateRideCost(km, tariff))).toEqual([0, 4400, 4440, 8400, 8436, 10200]);
});
