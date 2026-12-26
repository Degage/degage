import type { McpServer } from '@modelcontextprotocol/server';
import { readCarBrand } from '@/actions/car-brand/read';
import type { McpAuthContext } from '@/mcp/auth-context';
import { mcpJsonResult, mcpTextResult, registerMcpTool } from '@/mcp/tools/register-tool';
import { carBrandReadMcpInputSchema } from '@/mcp/tools/car-brand-input-schemas';

export const registerReadCarBrandTool = (server: McpServer, getContext: () => McpAuthContext | null, requiredScope: string): void => {
  registerMcpTool(
    server,
    'read_car_brand',
    {
      description: 'Read a single car brand by UUID, including code, active status, and all locale names.',
      inputSchema: carBrandReadMcpInputSchema,
    },
    { getContext, scope: requiredScope },
    async (input) => {
      try {
        const brand = await readCarBrand(input.id);

        return mcpJsonResult(brand);
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Failed to read car brand';
        return mcpTextResult(message, true);
      }
    },
  );
};
