import type { McpServer } from '@modelcontextprotocol/server';
import { createDocumentationGroup } from '@/actions/documentation-group/create';
import { Permission } from '@/domain/permission.model';
import type { McpAuthContext } from '@/mcp/auth-context';
import { mcpJsonResult, mcpTextResult, registerMcpTool } from '@/mcp/tools/register-tool';
import { documentationGroupCreateBodySchema, documentationGroupCreateMcpInputSchema } from '@/mcp/tools/documentation-group-input-schemas';

export const registerCreateDocumentationGroupTool = (
  server: McpServer,
  getContext: () => McpAuthContext | null,
  requiredScope: string,
): void => {
  registerMcpTool(
    server,
    'create_documentation_group',
    {
      description: 'Create a documentation group. Send sort order, display name, and a translation per locale (en, nl, fr).',
      inputSchema: documentationGroupCreateMcpInputSchema,
    },
    { getContext, scope: requiredScope, permission: Permission.ADMIN },
    async (input) => {
      try {
        const group = documentationGroupCreateBodySchema.parse(input);
        const created = await createDocumentationGroup(group);

        return mcpJsonResult(created);
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Failed to create documentation group';
        return mcpTextResult(message, true);
      }
    },
  );
};
