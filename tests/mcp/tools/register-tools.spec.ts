import { afterEach, describe, expect, it, vi } from 'vitest';
import { Permission } from '@/domain/permission.model';
import type { McpAuthContext } from '@/mcp/auth-context';

const {
  registerSearchDocumentationTool,
  registerCreateDocumentationTool,
  registerUpdateDocumentationTool,
  registerSearchDocumentationGroupsTool,
  registerSearchFuelTypesTool,
  registerSearchCarBrandsTool,
  registerReadCarBrandTool,
  registerSearchCarTypesTool,
  registerSearchTownsTool,
  registerCreateSimulationTool,
  registerCreateDocumentationGroupTool,
  registerUpdateDocumentationGroupTool,
  registerSearchChatConversationsTool,
  registerCreateSimulationPrompt,
} = vi.hoisted(() => ({
  registerSearchDocumentationTool: vi.fn(),
  registerCreateDocumentationTool: vi.fn(),
  registerUpdateDocumentationTool: vi.fn(),
  registerSearchDocumentationGroupsTool: vi.fn(),
  registerSearchFuelTypesTool: vi.fn(),
  registerSearchCarBrandsTool: vi.fn(),
  registerReadCarBrandTool: vi.fn(),
  registerSearchCarTypesTool: vi.fn(),
  registerSearchTownsTool: vi.fn(),
  registerCreateSimulationTool: vi.fn(),
  registerCreateDocumentationGroupTool: vi.fn(),
  registerUpdateDocumentationGroupTool: vi.fn(),
  registerSearchChatConversationsTool: vi.fn(),
  registerCreateSimulationPrompt: vi.fn(),
}));

vi.mock('@/mcp/tools/search-documentation', () => ({
  registerSearchDocumentationTool,
}));

vi.mock('@/mcp/tools/create-documentation', () => ({
  registerCreateDocumentationTool,
}));

vi.mock('@/mcp/tools/update-documentation', () => ({
  registerUpdateDocumentationTool,
}));

vi.mock('@/mcp/tools/search-documentation-groups', () => ({
  registerSearchDocumentationGroupsTool,
}));

vi.mock('@/mcp/tools/search-fuel-types', () => ({
  registerSearchFuelTypesTool,
}));

vi.mock('@/mcp/tools/search-car-brands', () => ({
  registerSearchCarBrandsTool,
}));

vi.mock('@/mcp/tools/read-car-brand', () => ({
  registerReadCarBrandTool,
}));

vi.mock('@/mcp/tools/search-car-types', () => ({
  registerSearchCarTypesTool,
}));

vi.mock('@/mcp/tools/search-towns', () => ({
  registerSearchTownsTool,
}));

vi.mock('@/mcp/tools/create-simulation', () => ({
  registerCreateSimulationTool,
}));

vi.mock('@/mcp/prompts/create-simulation', () => ({
  registerCreateSimulationPrompt,
}));

vi.mock('@/mcp/tools/create-documentation-group', () => ({
  registerCreateDocumentationGroupTool,
}));

vi.mock('@/mcp/tools/update-documentation-group', () => ({
  registerUpdateDocumentationGroupTool,
}));

vi.mock('@/mcp/tools/search-chat-conversations', () => ({
  registerSearchChatConversationsTool,
}));

import { runWithMcpAuthContext } from '@/mcp/request-context';
import { registerMcpTools } from '@/mcp/tools/register-tools';

const server = {} as Parameters<typeof registerMcpTools>[0];

const baseContext: McpAuthContext = {
  userId: 'user-1',
  emailVerified: true,
  banned: false,
  permissions: [],
  scopes: ['mcp:user'],
  clientId: 'client-1',
};

describe('registerMcpTools', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('registers no tools without auth context', () => {
    registerMcpTools(server);
    expect(registerSearchDocumentationTool).not.toHaveBeenCalled();
    expect(registerSearchDocumentationGroupsTool).not.toHaveBeenCalled();
    expect(registerSearchFuelTypesTool).not.toHaveBeenCalled();
    expect(registerSearchCarBrandsTool).not.toHaveBeenCalled();
    expect(registerReadCarBrandTool).not.toHaveBeenCalled();
    expect(registerSearchCarTypesTool).not.toHaveBeenCalled();
    expect(registerSearchTownsTool).not.toHaveBeenCalled();
    expect(registerCreateSimulationTool).not.toHaveBeenCalled();
    expect(registerCreateSimulationPrompt).not.toHaveBeenCalled();
    expect(registerCreateDocumentationTool).not.toHaveBeenCalled();
    expect(registerUpdateDocumentationTool).not.toHaveBeenCalled();
    expect(registerCreateDocumentationGroupTool).not.toHaveBeenCalled();
    expect(registerUpdateDocumentationGroupTool).not.toHaveBeenCalled();
    expect(registerSearchChatConversationsTool).not.toHaveBeenCalled();
  });

  it('registers only search tools for a verified user with mcp:user scope', () => {
    runWithMcpAuthContext(baseContext, () => registerMcpTools(server));

    expect(registerSearchDocumentationTool).toHaveBeenCalledTimes(1);
    expect(registerSearchDocumentationGroupsTool).toHaveBeenCalledTimes(1);
    expect(registerSearchFuelTypesTool).toHaveBeenCalledTimes(1);
    expect(registerSearchCarBrandsTool).toHaveBeenCalledTimes(1);
    expect(registerReadCarBrandTool).toHaveBeenCalledTimes(1);
    expect(registerSearchCarTypesTool).toHaveBeenCalledTimes(1);
    expect(registerSearchTownsTool).toHaveBeenCalledTimes(1);
    expect(registerCreateSimulationTool).toHaveBeenCalledTimes(1);
    expect(registerCreateSimulationPrompt).toHaveBeenCalledTimes(1);
    expect(registerCreateDocumentationTool).not.toHaveBeenCalled();
    expect(registerUpdateDocumentationTool).not.toHaveBeenCalled();
    expect(registerCreateDocumentationGroupTool).not.toHaveBeenCalled();
    expect(registerUpdateDocumentationGroupTool).not.toHaveBeenCalled();
    expect(registerSearchChatConversationsTool).not.toHaveBeenCalled();
  });

  it('registers all tools for a verified admin with both scopes', () => {
    runWithMcpAuthContext(
      {
        ...baseContext,
        permissions: [Permission.ADMIN, Permission.ADMIN],
        scopes: ['mcp:user', 'mcp:admin'],
      },
      () => registerMcpTools(server),
    );

    expect(registerSearchDocumentationTool).toHaveBeenCalledTimes(1);
    expect(registerSearchDocumentationGroupsTool).toHaveBeenCalledTimes(1);
    expect(registerSearchFuelTypesTool).toHaveBeenCalledTimes(1);
    expect(registerSearchCarBrandsTool).toHaveBeenCalledTimes(1);
    expect(registerReadCarBrandTool).toHaveBeenCalledTimes(1);
    expect(registerSearchCarTypesTool).toHaveBeenCalledTimes(1);
    expect(registerSearchTownsTool).toHaveBeenCalledTimes(1);
    expect(registerCreateSimulationTool).toHaveBeenCalledTimes(1);
    expect(registerCreateSimulationPrompt).toHaveBeenCalledTimes(1);
    expect(registerCreateDocumentationTool).toHaveBeenCalledTimes(1);
    expect(registerUpdateDocumentationTool).toHaveBeenCalledTimes(1);
    expect(registerCreateDocumentationGroupTool).toHaveBeenCalledTimes(1);
    expect(registerUpdateDocumentationGroupTool).toHaveBeenCalledTimes(1);
    expect(registerSearchChatConversationsTool).toHaveBeenCalledTimes(1);
  });

  it('registers no tools when email is unverified', () => {
    runWithMcpAuthContext({ ...baseContext, emailVerified: false }, () => registerMcpTools(server));

    expect(registerSearchDocumentationTool).not.toHaveBeenCalled();
    expect(registerSearchDocumentationGroupsTool).not.toHaveBeenCalled();
    expect(registerSearchFuelTypesTool).not.toHaveBeenCalled();
    expect(registerSearchCarBrandsTool).not.toHaveBeenCalled();
    expect(registerReadCarBrandTool).not.toHaveBeenCalled();
    expect(registerSearchCarTypesTool).not.toHaveBeenCalled();
    expect(registerSearchTownsTool).not.toHaveBeenCalled();
    expect(registerCreateSimulationTool).not.toHaveBeenCalled();
    expect(registerCreateSimulationPrompt).not.toHaveBeenCalled();
    expect(registerCreateDocumentationTool).not.toHaveBeenCalled();
    expect(registerUpdateDocumentationTool).not.toHaveBeenCalled();
    expect(registerCreateDocumentationGroupTool).not.toHaveBeenCalled();
    expect(registerUpdateDocumentationGroupTool).not.toHaveBeenCalled();
    expect(registerSearchChatConversationsTool).not.toHaveBeenCalled();
  });

  it('does not register admin tools when admin scope is missing', () => {
    runWithMcpAuthContext(
      {
        ...baseContext,
        permissions: [Permission.ADMIN, Permission.ADMIN],
        scopes: ['mcp:user'],
      },
      () => registerMcpTools(server),
    );

    expect(registerSearchDocumentationTool).toHaveBeenCalledTimes(1);
    expect(registerSearchDocumentationGroupsTool).toHaveBeenCalledTimes(1);
    expect(registerSearchFuelTypesTool).toHaveBeenCalledTimes(1);
    expect(registerSearchCarBrandsTool).toHaveBeenCalledTimes(1);
    expect(registerReadCarBrandTool).toHaveBeenCalledTimes(1);
    expect(registerSearchCarTypesTool).toHaveBeenCalledTimes(1);
    expect(registerSearchTownsTool).toHaveBeenCalledTimes(1);
    expect(registerCreateSimulationTool).toHaveBeenCalledTimes(1);
    expect(registerCreateSimulationPrompt).toHaveBeenCalledTimes(1);
    expect(registerCreateDocumentationTool).not.toHaveBeenCalled();
    expect(registerUpdateDocumentationTool).not.toHaveBeenCalled();
    expect(registerCreateDocumentationGroupTool).not.toHaveBeenCalled();
    expect(registerUpdateDocumentationGroupTool).not.toHaveBeenCalled();
    expect(registerSearchChatConversationsTool).not.toHaveBeenCalled();
  });
});
