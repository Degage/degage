import type { CallToolResult, McpServer, ServerContext } from '@modelcontextprotocol/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as z from 'zod';
import { Permission } from '@/domain/permission.model';
import type { McpAuthContext } from '@/mcp/auth-context';
import { mcpJsonResult, mcpTextResult, registerMcpTool } from '@/mcp/tools/register-tool';

type Callback = (input: unknown, extra: ServerContext) => Promise<CallToolResult>;

const context = (overrides: Partial<McpAuthContext> = {}): McpAuthContext => ({
  userId: 'user-1',
  emailVerified: true,
  banned: false,
  permissions: [],
  scopes: ['mcp:user'],
  clientId: 'client-1',
  ...overrides,
});

const register = (ctx: McpAuthContext | null, access: { permission?: Permission; denied?: () => CallToolResult } = {}) => {
  const registerTool = vi.fn();
  const run = vi.fn(async () => mcpTextResult('ran'));
  const config = { description: 'Test tool', inputSchema: z.object({ q: z.string() }) };
  registerMcpTool({ registerTool } as unknown as McpServer, 'test_tool', config, { getContext: () => ctx, scope: 'mcp:user', ...access }, run);
  const [name, registeredConfig, callback] = registerTool.mock.calls[0] as [string, unknown, Callback];
  return { name, registeredConfig, config, run, call: (input: unknown = { q: 'x' }) => callback(input, {} as ServerContext) };
};

describe('registerMcpTool', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('registers the tool under its name with the given config', () => {
    const { name, registeredConfig, config } = register(context());
    expect(name).toBe('test_tool');
    expect(registeredConfig).toBe(config);
  });

  it('runs the tool with the input and the verified context', async () => {
    const ctx = context();
    const { call, run } = register(ctx);
    expect(await call({ q: 'diesel' })).toEqual(mcpTextResult('ran'));
    expect(run).toHaveBeenCalledWith({ q: 'diesel' }, ctx, {});
  });

  it('returns Unauthorized without an auth context', async () => {
    const { call, run } = register(null);
    expect(await call()).toEqual({ content: [{ type: 'text', text: 'Unauthorized' }], isError: true });
    expect(run).not.toHaveBeenCalled();
  });

  it.each([
    ['banned', { banned: true }, 'Your account is banned.'],
    ['unverified', { emailVerified: false }, 'Verify your email before using MCP tools.'],
    ['missing scope', { scopes: [] }, 'This token does not include the required MCP scope.'],
  ])('returns the gate message when %s', async (_label, overrides, message) => {
    const { call, run } = register(context(overrides));
    expect(await call()).toEqual({ content: [{ type: 'text', text: message }], isError: true });
    expect(run).not.toHaveBeenCalled();
  });

  it('checks the permission when one is required', async () => {
    const { call, run } = register(context(), { permission: Permission.ADMIN });
    expect(await call()).toEqual({ content: [{ type: 'text', text: 'You do not have permission to use this tool.' }], isError: true });
    expect(run).not.toHaveBeenCalled();
  });

  it('uses a custom denied response when given', async () => {
    const denied = vi.fn(() => mcpTextResult('custom', true));
    const { call } = register(context({ banned: true }), { denied });
    expect(await call()).toEqual(mcpTextResult('custom', true));
    expect(denied).toHaveBeenCalledWith('banned');
  });
});

describe('MCP results', () => {
  it('formats text and JSON results', () => {
    expect(mcpTextResult('hello')).toEqual({ content: [{ type: 'text', text: 'hello' }] });
    expect(mcpTextResult('oops', true)).toEqual({ content: [{ type: 'text', text: 'oops' }], isError: true });
    expect(mcpJsonResult({ a: 1 })).toEqual({ content: [{ type: 'text', text: '{\n  "a": 1\n}' }] });
  });
});
