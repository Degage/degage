import { afterEach, beforeEach, expect, it, vi } from 'vitest';

vi.mock('@/auth', () => ({ auth: { api: { getSession: vi.fn() } } }));
vi.mock('next/headers', () => ({
  headers: vi.fn().mockResolvedValue(new Headers()),
  cookies: vi.fn().mockResolvedValue({ get: () => undefined }),
}));
vi.mock('@/actions/feature-flag/read', () => ({ isFeatureFlagEnabled: vi.fn().mockResolvedValue(true) }));
vi.mock('@/actions/play-connector/get-session-cookie', () => ({
  getPlaySessionCookie: vi.fn().mockResolvedValue({ cookieHeader: 'member-session' }),
}));

import { DELETE, GET, POST } from '@/api/car-sharing/my-cars/[pcId]/recurring-reservations/route';
import { auth } from '@/auth';

const request = {
  name: 'Regular use',
  startDate: '2027-02-01',
  endDate: '2027-03-01',
  startTime: '10:00',
  endTime: '11:30',
  intervalWeeks: 2,
  weekdays: ['MONDAY', 'WEDNESDAY'],
  skipConflicts: false,
};

const series = {
  id: 21,
  status: 'ACTIVE',
  name: request.name,
  start_period: request.startDate,
  end_period: request.endDate,
  start_time: request.startTime,
  end_time: request.endTime,
  nr_of_weeks: request.intervalWeeks,
  day_of_week: [...request.weekdays].reverse(),
};

function call(method: 'GET' | 'POST' | 'DELETE', carId: number, body?: unknown) {
  const handler = { GET, POST, DELETE }[method];
  return handler(
    new Request(`http://localhost/api/car-sharing/my-cars/${carId}/recurring-reservations`, {
      method,
      ...(body === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
    }) as Parameters<typeof GET>[0],
    { params: Promise.resolve({ pcId: String(carId) }) },
  );
}

function legacy({ active = false, overlap = false, removeOnCancel = true } = {}) {
  let visible = active;
  const creates: Array<{ ignoreWarning: boolean; recurringRes: Record<string, unknown> }> = [];
  const cancellations: number[] = [];
  const fetchLegacy = vi.fn(async (url: string, init?: RequestInit) => {
    const path = new URL(url).pathname;
    expect(new Headers(init?.headers).get('cookie')).toBe('member-session');
    if (path === '/cars') {
      return new Response(`<div id="resultsTable"><table id="dataTables-cars"><tbody>
      <tr><td><a href="/dashboard/mijn_auto/7">Dashboard</a><a href="/cars/view?id=7">Milo</a></td></tr>
      </tbody></table></div>`);
    }
    if (path !== '/graphql') throw new Error(`Unexpected legacy request: ${path}`);
    const { query, variables } = JSON.parse(String(init?.body));
    if (query.includes('query getRecurringReservations')) {
      expect(variables).toEqual({ carId: 7, status: 'ACTIVE' });
      return Response.json({ data: { getRecurringReservations: visible ? [series] : [] } });
    }
    if (query.includes('mutation createRecurringReservation')) {
      creates.push(variables);
      if (overlap && !variables.ignoreWarning) {
        return Response.json({ data: { createRecurringReservation: null }, errors: [{ message: 'Car is not available at that moment' }] });
      }
      visible = true;
      return Response.json({ data: { createRecurringReservation: null } });
    }
    if (query.includes('mutation cancelRecurringReservation')) {
      cancellations.push(variables.id);
      if (removeOnCancel) visible = false;
      return Response.json({ data: { cancelRecurringReservation: true } });
    }
    throw new Error('Unexpected recurring reservation operation');
  });
  vi.stubGlobal('fetch', fetchLegacy);
  return { creates, cancellations, fetchLegacy };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-12-22T10:00:00Z'));
  vi.mocked(auth.api.getSession).mockResolvedValue({ user: { id: 'member' }, session: {} } as never);
});

afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

it('allows you to book free occurrences only after confirming the overlap and verifies the series', async () => {
  const { creates } = legacy({ overlap: true });
  const warning = await call('POST', 7, request);
  expect(warning.status).toBe(409);
  expect(await warning.json()).toEqual({ code: 'conflict' });
  expect(creates.map(({ ignoreWarning }) => ignoreWarning)).toEqual([false]);

  const confirmed = await call('POST', 7, { ...request, skipConflicts: true });
  expect(await confirmed.json()).toEqual({ status: 'saved' });
  expect(creates[1]).toEqual({
    ignoreWarning: true,
    recurringRes: {
      carid: 7,
      name: request.name,
      start_period: request.startDate,
      end_period: request.endDate,
      start_time: request.startTime,
      end_time: request.endTime,
      day_of_week: request.weekdays,
      nr_of_weeks: request.intervalWeeks,
    },
  });

  const repeat = await call('POST', 7, request);
  expect(await repeat.json()).toEqual({ status: 'saved' });
  expect(creates).toHaveLength(2);
  const listed = await call('GET', 7);
  expect(listed.headers.get('Cache-Control')).toBe('private, no-store');
  expect(await listed.json()).toMatchObject({ reservations: [{ id: series.id, name: request.name, intervalWeeks: 2 }] });
});

it('denies access to another car or to a series outside the selected owned car', async () => {
  const { creates, cancellations } = legacy({ active: true });
  expect((await call('GET', 8)).status).toBe(404);
  expect((await call('POST', 8, request)).status).toBe(404);
  expect((await call('DELETE', 8, { id: series.id })).status).toBe(404);
  expect((await call('DELETE', 7, { id: 999 })).status).toBe(404);
  expect(creates).toHaveLength(0);
  expect(cancellations).toHaveLength(0);
});

it.each([true, false])('confirms cancellation when the series is removed from Degapp (%s)', async (removeOnCancel) => {
  const { cancellations } = legacy({ active: true, removeOnCancel });
  const response = await call('DELETE', 7, { id: series.id });
  expect(response.status).toBe(removeOnCancel ? 200 : 502);
  expect(await response.json()).toEqual(removeOnCancel ? { status: 'cancelled' } : { code: 'unconfirmed' });
  expect(cancellations).toEqual([series.id]);
});

it('rejects a start date outside the bookable range before calling Degapp', async () => {
  const { fetchLegacy } = legacy();
  expect((await call('POST', 7, { ...request, startDate: '2026-12-20' })).status).toBe(400);
  expect(fetchLegacy).not.toHaveBeenCalled();
});
