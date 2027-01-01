import { afterEach, describe, expect, it, vi } from 'vitest';
import { after } from 'next/server';
import { getRequestContentLocale, getRequestId, getRequestLocale, getRequestUserId, withRequestContext } from '@/context/request-context';
import { defaultUILocale, getContentLocale } from '@/i18n/locales';
import { flushTelemetry } from '@/lib/flush-telemetry';

const createMcpHandler = vi.fn((..._args: unknown[]) => vi.fn(async () => new Response('ok')));
const withMcpAuth = vi.fn((_handler: unknown, _verify: unknown) => vi.fn(async () => new Response('ok')));
const instrument = vi.fn();
const getPostHogClient = vi.fn(() => ({ flush: vi.fn() }));

vi.mock('next/server', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/server')>()),
  after: vi.fn(),
}));

vi.mock('mcp-handler', () => ({
  createMcpHandler,
  experimental_withMcpAuth: withMcpAuth,
}));

vi.mock('@posthog/mcp', () => ({
  instrument,
}));

vi.mock('@/integrations/posthog', () => ({
  isPostHogEnabled: true,
  getPostHogClient,
}));

vi.mock('@/lib/flush-telemetry', () => ({
  flushTelemetry: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('@/mcp/verify-token', () => ({
  verifyMcpAccessToken: vi.fn(),
}));

vi.mock('@/mcp/tools/register-tools', () => ({
  registerMcpTools: vi.fn(),
}));

describe('createMcpRouteHandlers', () => {
  const originalMcpEnabled = process.env.MCP_ENABLED;

  afterEach(() => {
    process.env.MCP_ENABLED = originalMcpEnabled;
    vi.clearAllMocks();
  });

  it('reports the MCP server on the route handler options', async () => {
    process.env.MCP_ENABLED = 'true';
    process.env.BETTER_AUTH_URL = 'http://localhost:3000';

    const { createMcpRouteHandlers } = await import('@/mcp/create-route');
    createMcpRouteHandlers();

    expect(createMcpHandler).toHaveBeenCalledTimes(1);
    expect(createMcpHandler.mock.calls[0]?.[1]).toMatchObject({
      serverInfo: { name: 'deg-mcp', version: '1.0.0' },
    });
    expect(createMcpHandler.mock.calls[0]?.[2]).toBeUndefined();
  });

  it('adds the request id to generic MCP analytics and excludes car-sharing calls and their exceptions', async () => {
    process.env.MCP_ENABLED = 'true';
    process.env.BETTER_AUTH_URL = 'http://localhost:3000';

    const { createMcpRouteHandlers } = await import('@/mcp/create-route');
    createMcpRouteHandlers();

    const setup = createMcpHandler.mock.calls[0]?.[0] as unknown as (server: unknown) => void;
    const server = { tool: vi.fn() };
    setup(server);

    expect(instrument).toHaveBeenCalledWith(server, expect.anything(), expect.objectContaining({ identify: expect.any(Function) }));
    const { beforeSend } = instrument.mock.calls[0][2];
    const documentation = { event: '$mcp_tool_call', properties: { $mcp_tool_name: 'search_documentation' } };
    const sent = withRequestContext({ locale: defaultUILocale, contentLocale: getContentLocale(defaultUILocale), requestId: 'request-1' }, () =>
      beforeSend(documentation),
    );
    expect(sent).toEqual({ ...documentation, properties: { ...documentation.properties, request_id: 'request-1' } });
    for (const event of ['$mcp_tool_call', '$exception']) {
      expect(beforeSend({ event, properties: { $mcp_tool_name: 'list_car_sharing' } })).toBeNull();
      expect(beforeSend({ event, properties: { $mcp_tool_name: 'cancel_car_reservation' } })).toBeNull();
    }
  });

  it('flushes telemetry after the response instead of when the handler returns', async () => {
    process.env.MCP_ENABLED = 'true';
    process.env.BETTER_AUTH_URL = 'http://localhost:3000';

    const { createMcpRouteHandlers } = await import('@/mcp/create-route');
    createMcpRouteHandlers();
    const handler = withMcpAuth.mock.calls[0]?.[0] as (req: Request) => Promise<Response>;
    await handler(new Request('http://localhost:3000/mcp', { method: 'POST' }));

    expect(after).toHaveBeenCalledExactlyOnceWith(flushTelemetry);
    expect(flushTelemetry).not.toHaveBeenCalled();
  });

  it('runs every MCP request inside a request context for the token user', async () => {
    process.env.MCP_ENABLED = 'true';
    process.env.BETTER_AUTH_URL = 'http://localhost:3000';
    const seen: { userId?: string; requestId?: string; locale: string; contentLocale: string }[] = [];
    createMcpHandler.mockImplementationOnce(() =>
      vi.fn(async () => {
        seen.push({
          userId: getRequestUserId(),
          requestId: getRequestId(),
          locale: getRequestLocale(),
          contentLocale: getRequestContentLocale(),
        });
        return new Response('ok');
      }),
    );

    const { createMcpRouteHandlers } = await import('@/mcp/create-route');
    createMcpRouteHandlers();
    const handler = withMcpAuth.mock.calls[0]?.[0] as (req: Request & { auth?: unknown }) => Promise<Response>;
    const request = (userId?: string) =>
      Object.assign(new Request('http://localhost:3000/mcp', { method: 'POST' }), {
        auth: userId ? { extra: { mcpContext: { userId } } } : undefined,
      });

    await handler(request('user-1'));
    await handler(request('user-1'));
    await handler(request());

    const context = { locale: defaultUILocale, contentLocale: getContentLocale(defaultUILocale), requestId: expect.any(String) };
    expect(seen).toEqual([
      { ...context, userId: 'user-1' },
      { ...context, userId: 'user-1' },
      { ...context, userId: undefined },
    ]);
    expect(seen[0].requestId).not.toBe(seen[1].requestId);
  });
});
