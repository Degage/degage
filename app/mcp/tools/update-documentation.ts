import type { McpServer } from '@modelcontextprotocol/server';
import { updateDocumentation } from '@/actions/documentation/update';
import { Permission } from '@/domain/permission.model';
import type { McpAuthContext } from '@/mcp/auth-context';
import { mcpJsonResult, mcpTextResult, registerMcpTool } from '@/mcp/tools/register-tool';
import { documentationUpdateBodySchema, documentationUpdateMcpInputSchema } from '@/mcp/tools/documentation-input-schemas';

export const registerUpdateDocumentationTool = (server: McpServer, getContext: () => McpAuthContext | null, requiredScope: string): void => {
  registerMcpTool(
    server,
    'update_documentation',
    {
      description:
        'Replace a documentation article. Use search_documentation to load the current record, ' +
        'change the desired fields, then send the complete object including all translations. ' +
        'This is a full replace, not a partial update. Generates search embeddings after save; unchanged content is skipped.',
      inputSchema: documentationUpdateMcpInputSchema,
    },
    { getContext, scope: requiredScope, permission: Permission.ADMIN },
    async (input) => {
      try {
        const doc = documentationUpdateBodySchema.parse(input);
        const updated = await updateDocumentation(doc);

        return mcpJsonResult(updated);
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Failed to update documentation';
        return mcpTextResult(message, true);
      }
    },
  );
};
