import { afterEach, describe, expect, it, vi } from 'vitest';

const createMcpHandler = vi.fn((..._args: unknown[]) => vi.fn(async () => new Response('ok')));
const withMcpAuth = vi.fn((_handler: unknown, _verify: unknown) => vi.fn(async () => new Response('ok')));
const instrument = vi.fn();
const getPostHogClient = vi.fn(() => ({ flush: vi.fn() }));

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
  flushPostHogEvents: vi.fn().mockResolvedValue(undefined),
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

  it('preserves generic MCP analytics and excludes car-sharing calls and their exceptions', async () => {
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
    expect(beforeSend(documentation)).toBe(documentation);
    for (const event of ['$mcp_tool_call', '$exception']) {
      expect(beforeSend({ event, properties: { $mcp_tool_name: 'list_car_sharing' } })).toBeNull();
      expect(beforeSend({ event, properties: { $mcp_tool_name: 'cancel_car_reservation' } })).toBeNull();
    }
  });
});
