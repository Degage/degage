import type { McpServer } from '@modelcontextprotocol/server';
import { Permission } from '@/domain/permission.model';
import { canUseMcpTools } from '@/mcp/auth-context';
import { mcpRoleScope } from '@/mcp/config';
import { getMcpAuthContext } from '@/mcp/request-context';
import { registerCreateSimulationPrompt } from '@/mcp/prompts/create-simulation';
import { registerCreateDocumentationTool } from '@/mcp/tools/create-documentation';
import { registerCreateDocumentationGroupTool } from '@/mcp/tools/create-documentation-group';
import { registerCreateSimulationTool } from '@/mcp/tools/create-simulation';
import { registerReadCarBrandTool } from '@/mcp/tools/read-car-brand';
import { registerSearchCarBrandsTool } from '@/mcp/tools/search-car-brands';
import { registerSearchCarTypesTool } from '@/mcp/tools/search-car-types';
import { registerSearchChatConversationsTool } from '@/mcp/tools/search-chat-conversations';
import { registerSearchDocumentationGroupsTool } from '@/mcp/tools/search-documentation-groups';
import { registerSearchFuelTypesTool } from '@/mcp/tools/search-fuel-types';
import { registerSearchTownsTool } from '@/mcp/tools/search-towns';
import { registerUpdateDocumentationGroupTool } from '@/mcp/tools/update-documentation-group';
import { registerUpdateDocumentationTool } from '@/mcp/tools/update-documentation';
import { registerSearchDocumentationTool } from '@/mcp/tools/search-documentation';
import { registerCarSharingTools } from '@/mcp/tools/car-sharing';

export const registerMcpTools = async (server: McpServer): Promise<void> => {
  const ctx = getMcpAuthContext();
  if (!ctx) return;

  const userScope = mcpRoleScope('user');
  const adminScope = mcpRoleScope('admin');

  if (canUseMcpTools(ctx, userScope).ok) {
    registerSearchDocumentationTool(server, getMcpAuthContext, userScope);
    registerSearchDocumentationGroupsTool(server, getMcpAuthContext, userScope);
    registerSearchFuelTypesTool(server, getMcpAuthContext, userScope);
    registerSearchCarBrandsTool(server, getMcpAuthContext, userScope);
    registerReadCarBrandTool(server, getMcpAuthContext, userScope);
    registerSearchCarTypesTool(server, getMcpAuthContext, userScope);
    registerSearchTownsTool(server, getMcpAuthContext, userScope);
    registerCreateSimulationTool(server, getMcpAuthContext, userScope);
    registerCreateSimulationPrompt(server);
  }

  if (canUseMcpTools(ctx, adminScope, Permission.ADMIN).ok) {
    registerCreateDocumentationTool(server, getMcpAuthContext, adminScope);
    registerUpdateDocumentationTool(server, getMcpAuthContext, adminScope);
    registerCreateDocumentationGroupTool(server, getMcpAuthContext, adminScope);
    registerUpdateDocumentationGroupTool(server, getMcpAuthContext, adminScope);
  }

  if (canUseMcpTools(ctx, adminScope, Permission.ADMIN).ok) {
    registerSearchChatConversationsTool(server, getMcpAuthContext, adminScope);
  }

  await registerCarSharingTools(server);
};
