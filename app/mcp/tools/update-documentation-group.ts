import type { McpServer } from '@modelcontextprotocol/server';
import { updateDocumentationGroup } from '@/actions/documentation-group/update';
import { Permission } from '@/domain/permission.model';
import type { McpAuthContext } from '@/mcp/auth-context';
import { mcpJsonResult, mcpTextResult, registerMcpTool } from '@/mcp/tools/register-tool';
import { documentationGroupUpdateBodySchema, documentationGroupUpdateMcpInputSchema } from '@/mcp/tools/documentation-group-input-schemas';

export const registerUpdateDocumentationGroupTool = (
  server: McpServer,
  getContext: () => McpAuthContext | null,
  requiredScope: string,
): void => {
  registerMcpTool(
    server,
    'update_documentation_group',
    {
      description:
        'Replace a documentation group. Use search_documentation_groups to load the current record, ' +
        'change the desired fields, then send the complete object including all translations. ' +
        'This is a full replace, not a partial update.',
      inputSchema: documentationGroupUpdateMcpInputSchema,
    },
    { getContext, scope: requiredScope, permission: Permission.ADMIN },
    async (input) => {
      try {
        const group = documentationGroupUpdateBodySchema.parse(input);
        const updated = await updateDocumentationGroup(group);

        return mcpJsonResult(updated);
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Failed to update documentation group';
        return mcpTextResult(message, true);
      }
    },
  );
};
