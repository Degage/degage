import type { McpServer } from '@modelcontextprotocol/server';
import { searchDocumentation } from '@/actions/documentation/search';
import { documentationFilterSchema } from '@/domain/documentation.filter';
import { Permission } from '@/domain/permission.model';
import { hasPermission } from '@/domain/permission.utils';
import type { McpAuthContext } from '@/mcp/auth-context';
import { mcpJsonResult, registerMcpTool } from '@/mcp/tools/register-tool';
import { documentationSearchMcpInputSchema } from '@/mcp/tools/documentation-input-schemas';

export const registerSearchDocumentationTool = (server: McpServer, getContext: () => McpAuthContext | null, requiredScope: string): void => {
  registerMcpTool(
    server,
    'search_documentation',
    {
      description:
        'List and search help documentation articles. ' +
        'Returns { records, total } with pagination and optional text query on title and content. ' +
        'Non-admin callers only see public articles.',
      inputSchema: documentationSearchMcpInputSchema,
    },
    { getContext, scope: requiredScope },
    async (input, ctx) => {
      const viewerIsAdmin = hasPermission({ id: ctx.userId, banned: ctx.banned, permissions: ctx.permissions }, Permission.ADMIN);
      const filter = documentationFilterSchema.parse({
        ...input,
        ...(viewerIsAdmin ? {} : { isPublic: true }),
      });

      const result = await searchDocumentation(filter, {
        isViewerAdmin: viewerIsAdmin,
        isAuthenticated: true,
      });

      return mcpJsonResult(result);
    },
  );
};
