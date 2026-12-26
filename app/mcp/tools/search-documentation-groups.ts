import type { McpServer } from '@modelcontextprotocol/server';
import { searchDocumentationGroups } from '@/actions/documentation-group/search';
import { documentationGroupFilterSchema } from '@/domain/documentation-group.filter';
import type { McpAuthContext } from '@/mcp/auth-context';
import { mcpJsonResult, registerMcpTool } from '@/mcp/tools/register-tool';
import { documentationGroupSearchMcpInputSchema } from '@/mcp/tools/documentation-group-input-schemas';

export const registerSearchDocumentationGroupsTool = (
  server: McpServer,
  getContext: () => McpAuthContext | null,
  requiredScope: string,
): void => {
  registerMcpTool(
    server,
    'search_documentation_groups',
    {
      description:
        'List and search documentation groups used to label and organise help articles. ' +
        'Returns { records, total } with pagination and optional text query on group names.',
      inputSchema: documentationGroupSearchMcpInputSchema,
    },
    { getContext, scope: requiredScope },
    async (input) => {
      const filter = documentationGroupFilterSchema.parse(input);

      const result = await searchDocumentationGroups(filter);

      return mcpJsonResult(result);
    },
  );
};
