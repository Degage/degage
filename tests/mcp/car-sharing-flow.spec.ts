// @vitest-environment node
import type { CallToolResult, Tool } from '@modelcontextprotocol/server';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

vi.mock('next/server', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/server')>()),
  after: vi.fn(),
}));
vi.mock('@/mcp/verify-token', () => ({ verifyMcpAccessToken: vi.fn() }));
vi.mock('@/actions/feature-flag/read', () => ({ isFeatureFlagEnabled: vi.fn() }));
vi.mock('@/storage/user/user.read', () => ({ dbUserReadPcId: vi.fn(async () => null) }));
vi.mock('@/actions/play-connector/get-session-cookie', () => ({ getPlaySessionCookie: vi.fn() }));
vi.mock('@/play-connector/client', () => ({ fetchPlay: vi.fn(), postPlayUrlEncodedForm: vi.fn() }));
vi.mock('@/integrations/posthog', () => ({
  captureEvent: vi.fn(),
  flushPostHogEvents: vi.fn().mockResolvedValue(undefined),
  isPostHogEnabled: false,
}));

import { isFeatureFlagEnabled } from '@/actions/feature-flag/read';
import { getRequestId, getRequestUserId } from '@/context/request-context';
import { getPlaySessionCookie } from '@/actions/play-connector/get-session-cookie';
import { CAR_SHARING_FEATURE_FLAG } from '@/domain/feature-flag.model';
import { captureEvent } from '@/integrations/posthog';
import { logger } from '@/lib/logger';
import { carSharingReadScope, carSharingWriteScope } from '@/mcp/config';
import { createMcpRouteHandlers } from '@/mcp/create-route';
import { carSharingCardsUri } from '@/mcp/ui/car-sharing-cards';
import { verifyMcpAccessToken } from '@/mcp/verify-token';
import { fetchPlay, postPlayUrlEncodedForm } from '@/play-connector/client';

const period = { from: '2026-12-03T10:00', until: '2026-12-03T18:00' };
const carLink = '<a href="/cars/view?id=3">Demo-auto</a>';
const cancelReason = 'TRIP_NO_LONGER_NECESSARY';
const declineReason = 'OWNER_REFUSED_CAR_FAILURE';

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-01T10:00:00Z'));
  vi.stubEnv('MCP_ENABLED', 'true');
  vi.stubEnv('BETTER_AUTH_URL', 'https://app.example');
  vi.stubEnv('PLAY_CONNECTOR_BASE_URL', 'https://degapp.example');

  vi.mocked(verifyMcpAccessToken).mockImplementation(async (token) => {
    if (!token || !['owner', 'borrower', 'read-only', 'legacy'].includes(token)) return undefined;
    const scopes = token === 'legacy' ? ['mcp:user'] : [carSharingReadScope, ...(token === 'read-only' ? [] : [carSharingWriteScope])];
    if (token === 'borrower') scopes.push('mcp:user');
    return {
      token,
      clientId: 'test-client',
      scopes,
      extra: {
        mcpContext: { userId: token, emailVerified: true, banned: false, permissions: [], scopes, clientId: 'test-client' },
      },
    };
  });
  vi.mocked(isFeatureFlagEnabled).mockResolvedValue(true);
  vi.mocked(getPlaySessionCookie).mockImplementation(async (userId) => ({ cookieHeader: userId }));
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.resetAllMocks();
});

function mcpClient() {
  const { POST } = createMcpRouteHandlers();
  let id = 0;
  async function send(token: string, method: string, params = {}) {
    return POST(
      new Request('https://app.example/mcp', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream' },
        body: JSON.stringify({ jsonrpc: '2.0', id: ++id, method, params }),
      }),
    );
  }
  async function rpc(token: string, method: string, params = {}) {
    const response = await send(token, method, params);
    expect(response.status).toBe(200);
    const body = await response.text();
    return JSON.parse(
      body.startsWith('{')
        ? body
        : body
            .split('\n')
            .find((line) => line.startsWith('data: '))!
            .slice(6),
    );
  }
  return {
    send,
    rpc,
    call: async (token: string, name: string, args = {}): Promise<CallToolResult> => {
      const { result } = await rpc(token, 'tools/call', { name, arguments: args });
      return result;
    },
    list: async (token: string): Promise<Tool[]> => (await rpc(token, 'tools/list')).result.tools,
  };
}

function mockDegapp() {
  let reservationId = 20;
  let status: 'absent' | 'REQUEST' | 'ACCEPTED' | 'REFUSED' | 'CANCELLED' = 'absent';
  const reviewLink = () => `<a href="/reservation/aor?id=${reservationId}">Review request</a>`;
  const form = (action: string, fields = '') => `<form method="post" action="${action}">${fields}</form>`;
  const html = (body: string) => ({ html: body, status: 200 });
  const calendarRow = (id: number, collapse: string) =>
    `<div id="rij" class="row"><div><a href="${collapse}">Car ${id}</a></div><div>1.3 km</div></div>`;

  vi.mocked(fetchPlay).mockImplementation(async (path, session) => {
    const url = new URL(path, 'https://degapp.example');
    const { pathname, searchParams } = url;
    switch (pathname) {
      case '/profile':
        return html(`<a href="/profile/edit?userId=${session === 'owner' ? 41 : 42}">Edit profile</a>`);
      case '/calendar/cars':
        return html(calendarRow(3, '#collapseExample-3') + calendarRow(4, '#collapseExample-4'));
      case '/calendar/list':
        return html(calendarRow(3, '#collapse-car-3'));
      case '/carprefs':
        return html('<form action="/carprefs"></form>');
      case '/cars':
        return html(
          `<div id="resultsTable"><table id="dataTables-cars"><tbody>${
            session === 'owner' ? `<tr><td>${carLink}<a href="/dashboard/mijn_auto/3">Dashboard</a></td></tr>` : ''
          }</tbody></table></div>`,
        );
      case '/trips/page': {
        const row =
          searchParams.get('filter') === `status=${status}`
            ? `
          <tr><td>${carLink}</td><td>do 03 dec 2026 10:00</td><td>do 03 dec 2026 18:00</td>
          <td><a href="/profile/byid?userId=42">Voorbeeldontlener</a></td>
          <td><a href="/trip?id=${reservationId}">Trip</a>${session === 'owner' && status === 'REQUEST' ? reviewLink() : ''}</td></tr>`
            : '';
        return html(`<table id="dataTables-trips"><tbody>${row}</tbody></table><p id="pagination" name="1,1"></p>`);
      }
      case '/reservation/create':
        return html(form('/reservation/create?carId=3'));
      case '/trip': {
        const statusLabel = {
          absent: '',
          REQUEST: 'In aanvraag',
          ACCEPTED: 'Aanvraag goedgekeurd',
          REFUSED: 'Aanvraag geweigerd',
          CANCELLED: 'Reservatie geannuleerd',
        };
        const actions =
          session === 'owner' && status === 'REQUEST' ? reviewLink() : `<a href="/reservation/cancel?id=${reservationId}">Cancel</a>`;
        return html(`<dl><dt>Auto</dt><dd>${carLink}</dd><dt>Opmerkingen</dt><dd>Private pickup note</dd>
          <dt>Status</dt><dd>${statusLabel[status]}</dd></dl>${actions}`);
      }
      case '/cars/view':
        return html('<p><strong>Eigenaar:</strong>Owner<br><strong>Tel:</strong>0123456789</p>');
      case '/reservation/aor':
        return html(
          form(
            path,
            `<button type="submit" name="status" value="ACCEPTED">Approve</button>
          <button type="submit" name="status" value="REFUSED">Decline</button>
          <select name="rejectReason"><option value="${declineReason}">Reason</option></select>`,
          ),
        );
      case '/reservation/cancelearly':
        return html(form(path, `<select name="cancelReason"><option value="USER_EARLY_CANCEL_${cancelReason}">Reason</option></select>`));
      default:
        throw new Error(`Unexpected fixture path: ${path}`);
    }
  });

  vi.mocked(postPlayUrlEncodedForm).mockImplementation(async (path, session, fields) => {
    if (path === '/reservation/create?carId=3' && session === 'borrower') {
      reservationId++;
      status = 'REQUEST';
      return { status: 303, location: '/trips' };
    }
    if (path === `/reservation/aor?id=${reservationId}` && session === 'owner') {
      status = fields.status === 'ACCEPTED' ? 'ACCEPTED' : 'REFUSED';
      return { status: 303, location: `/trip?id=${reservationId}` };
    }
    if (path === `/reservation/cancelearly?id=${reservationId}` && session === 'borrower') {
      status = 'CANCELLED';
      return { status: 303, location: `/trip?id=${reservationId}` };
    }
    throw new Error(`Unexpected fixture write: ${path}`);
  });
}

it('takes a ride from search to request, owner approval and borrower cancellation over MCP', async () => {
  mockDegapp();
  const client = mcpClient();
  const { structuredContent: search } = await client.call('borrower', 'search_available_cars', period);
  expect(search).toMatchObject({ cars: [{ pcId: 3 }], searchId: expect.any(String), timeZone: 'Europe/Brussels' });
  if (!search || typeof search !== 'object' || !('searchId' in search)) throw new Error('Expected the search to return an ID');
  const { searchId } = search;
  const request = { ...period, carPcId: 3, searchId, message: 'A trip to visit friends' };
  expect((await client.call('borrower', 'request_car_reservation', request)).structuredContent).toEqual({ status: 'requested' });
  expect((await client.call('borrower', 'request_car_reservation', request)).structuredContent).toEqual({
    status: 'requested',
    alreadyExists: true,
  });

  expect((await client.call('owner', 'list_car_sharing', { view: 'owned' })).structuredContent).toEqual({
    view: 'owned',
    cars: [{ pcId: 3, name: 'Demo-auto' }],
  });
  expect((await client.call('owner', 'list_car_sharing', { view: 'upcoming' })).structuredContent).toMatchObject({ reservations: [] });
  expect((await client.call('borrower', 'list_car_sharing', { view: 'incoming' })).structuredContent).toMatchObject({ reservations: [] });
  expect((await client.call('owner', 'list_car_sharing', { view: 'incoming' })).structuredContent).toMatchObject({
    reservations: [{ reservationPcId: 21, ...period, borrowerName: 'Voorbeeldontlener' }],
  });
  expect(
    (await client.call('borrower', 'review_reservation_request', { reservationPcId: 21, decision: 'accepted' })).structuredContent,
  ).toMatchObject({
    code: 'unavailable',
  });
  const cancellation = { reservationPcId: 21, reason: cancelReason, remarks: '' };
  expect((await client.call('owner', 'cancel_car_reservation', cancellation)).structuredContent).toMatchObject({ code: 'unavailable' });

  expect((await client.call('owner', 'review_reservation_request', { reservationPcId: 21, decision: 'accepted' })).structuredContent).toEqual({
    status: 'accepted',
  });
  const repeat = await client.call('owner', 'review_reservation_request', { reservationPcId: 21, decision: 'accepted', remarks: 'New note' });
  expect(repeat.structuredContent).toEqual({ status: 'accepted', alreadyApplied: true, messageSent: false });
  const reservations = await client.call('borrower', 'list_car_sharing', { view: 'upcoming' });
  expect(reservations.structuredContent).toMatchObject({ reservations: [{ reservationPcId: 21, status: 'confirmed', canCancel: true }] });
  expect(JSON.stringify(reservations)).not.toMatch(/Private pickup note|0123456789/);
  expect(vi.mocked(fetchPlay).mock.calls.some(([path]) => path.startsWith('/cars/view'))).toBe(false);
  expect((await client.call('borrower', 'cancel_car_reservation', cancellation)).structuredContent).toEqual({ status: 'cancelled' });
  expect((await client.call('borrower', 'list_car_sharing', { view: 'upcoming' })).structuredContent).toMatchObject({ reservations: [] });

  expect(captureEvent).toHaveBeenCalledWith(
    'car_sharing_reservation',
    expect.objectContaining({ source: 'mcp', search_id: searchId, outcome: 'requested' }),
    'borrower',
  );
  expect(JSON.stringify(vi.mocked(captureEvent).mock.calls)).not.toContain(request.message);
  expect(postPlayUrlEncodedForm).toHaveBeenCalledTimes(3);
});

it('runs car-sharing tools inside a request context for the token user', async () => {
  mockDegapp();
  const seen: { userId?: string; requestId?: string }[] = [];
  vi.mocked(captureEvent).mockImplementation(() => {
    seen.push({ userId: getRequestUserId(), requestId: getRequestId() });
  });
  const client = mcpClient();

  const { structuredContent: search } = await client.call('borrower', 'search_available_cars', period);
  const { searchId } = search as { searchId: string };
  await client.call('borrower', 'request_car_reservation', { ...period, carPcId: 3, searchId, message: 'A trip to visit friends' });

  expect(seen).toEqual([
    { userId: 'borrower', requestId: expect.any(String) },
    { userId: 'borrower', requestId: expect.any(String) },
  ]);
  expect(seen[0].requestId).not.toBe(seen[1].requestId);
});

it('logs the error when a car-sharing tool fails unexpectedly', async () => {
  const failure = new Error('Degapp timed out');
  vi.mocked(fetchPlay).mockRejectedValue(failure);
  const exception = vi.spyOn(logger, 'exception').mockImplementation(() => {});

  const response = await mcpClient().call('borrower', 'search_available_cars', period);

  expect(response.structuredContent).toMatchObject({ code: 'degapp_unavailable' });
  expect(exception).toHaveBeenCalledWith(failure, { operation: 'mcp.carSharing', tool: 'search_available_cars' });
  exception.mockRestore();
});

it('declines by the owner and blocks writes without write consent', async () => {
  mockDegapp();
  const client = mcpClient();
  const guest = await client.send('invalid', 'tools/list');
  expect(guest.status).toBe(401);
  expect(guest.headers.get('www-authenticate')).toContain('oauth-protected-resource/mcp');
  const readOnlyTools = await client.list('read-only');
  expect(readOnlyTools.map(({ name }) => name).sort()).toEqual(['list_car_sharing', 'search_available_cars']);
  expect(readOnlyTools.every((tool) => tool.annotations?.readOnlyHint === true)).toBe(true);
  const cards = carSharingCardsUri;
  expect(readOnlyTools.every((tool) => (tool._meta?.ui as { resourceUri?: string } | undefined)?.resourceUri === cards)).toBe(true);
  const { result: resource } = await client.rpc('read-only', 'resources/read', { uri: cards });
  expect(resource.contents).toEqual([
    { uri: cards, mimeType: 'text/html;profile=mcp-app', text: expect.any(String), _meta: expect.any(Object) },
  ]);
  expect((await client.rpc('legacy', 'resources/read', { uri: cards })).error).toBeDefined();
  const writeTool = (await client.list('owner')).find((tool) => tool.name === 'review_reservation_request');
  expect(writeTool?._meta?.ui).toBeUndefined();
  expect((await client.list('legacy')).some((tool) => tool.name === 'search_available_cars')).toBe(false);

  const request = { ...period, carPcId: 3, message: 'Test trip' };
  expect((await client.call('read-only', 'search_available_cars', period)).structuredContent).toMatchObject({ canWrite: false });
  expect((await client.call('borrower', 'search_available_cars', period)).structuredContent).toMatchObject({ canWrite: true });
  const forbidden = await client.rpc('read-only', 'tools/call', { name: 'request_car_reservation', arguments: request });
  expect(forbidden.error).toBeDefined();
  expect(postPlayUrlEncodedForm).not.toHaveBeenCalled();
  await client.call('borrower', 'request_car_reservation', request);
  const missingExplanation = await client.call('owner', 'review_reservation_request', {
    reservationPcId: 21,
    decision: 'declined',
    reason: 'OWNER_REFUSED_OTHER',
  });
  expect(missingExplanation.structuredContent).toMatchObject({ code: 'validation_error' });
  expect(
    (await client.call('owner', 'review_reservation_request', { reservationPcId: 21, decision: 'declined', reason: declineReason }))
      .structuredContent,
  ).toEqual({
    status: 'declined',
  });
  expect((await client.call('owner', 'list_car_sharing', { view: 'incoming' })).structuredContent).toMatchObject({ reservations: [] });
  expect(postPlayUrlEncodedForm).toHaveBeenCalledTimes(2);
});

it('blocks cached MCP cards and tool calls when the webapp car-sharing feature flag turns off', async () => {
  const client = mcpClient();
  const enabledTools = await client.list('borrower');
  expect(enabledTools.map(({ name }) => name)).toContain('request_car_reservation');
  expect(vi.mocked(isFeatureFlagEnabled)).toHaveBeenCalledWith(CAR_SHARING_FEATURE_FLAG);

  vi.mocked(isFeatureFlagEnabled).mockResolvedValue(false);
  const remainingTools = await client.list('borrower');
  expect(remainingTools.map(({ name }) => name)).toContain('search_documentation');
  expect(remainingTools.map(({ name }) => name)).not.toContain('search_available_cars');
  expect(remainingTools.map(({ name }) => name)).not.toContain('request_car_reservation');

  expect((await client.rpc('borrower', 'resources/read', { uri: carSharingCardsUri })).error).toBeDefined();
  expect((await client.rpc('borrower', 'tools/call', { name: 'search_available_cars', arguments: period })).error).toBeDefined();
  const write = await client.rpc('borrower', 'tools/call', {
    name: 'request_car_reservation',
    arguments: { ...period, carPcId: 3, message: 'Test trip' },
  });
  expect(write.error).toBeDefined();
  expect(getPlaySessionCookie).not.toHaveBeenCalled();

  vi.mocked(isFeatureFlagEnabled).mockResolvedValue(true);
  expect((await client.list('borrower')).map(({ name }) => name)).toContain('request_car_reservation');
});

it('keeps the rest of MCP available when the car-sharing feature flag cannot be read', async () => {
  vi.mocked(isFeatureFlagEnabled).mockRejectedValue(new Error('Flag lookup failed'));
  const client = mcpClient();
  const tools = await client.list('borrower');
  expect(tools.map(({ name }) => name)).toContain('search_documentation');
  expect(tools.map(({ name }) => name)).not.toContain('search_available_cars');
});
