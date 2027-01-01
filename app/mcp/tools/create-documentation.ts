import type { McpServer } from '@modelcontextprotocol/server';
import { createDocumentation } from '@/actions/documentation/create';
import { Permission } from '@/domain/permission.model';
import type { McpAuthContext } from '@/mcp/auth-context';
import { mcpJsonResult, mcpTextResult, registerMcpTool } from '@/mcp/tools/register-tool';
import { documentationCreateBodySchema, documentationCreateMcpInputSchema } from '@/mcp/tools/documentation-input-schemas';

export const registerCreateDocumentationTool = (server: McpServer, getContext: () => McpAuthContext | null, requiredScope: string): void => {
  registerMcpTool(
    server,
    'create_documentation',
    {
      description:
        'Create a documentation article. Send the complete object including all translations (en, nl, fr), ' +
        'audience roles, tags, and groups. An empty externalId is replaced with manual:{uuid}. ' +
        'Generates search embeddings after save; unchanged content is skipped.',
      inputSchema: documentationCreateMcpInputSchema,
    },
    { getContext, scope: requiredScope, permission: Permission.ADMIN },
    async (input) => {
      try {
        const doc = documentationCreateBodySchema.parse(input);
        const created = await createDocumentation(doc);

        return mcpJsonResult(created);
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Failed to create documentation';
        return mcpTextResult(message, true);
      }
    },
  );
};
