import type { McpServer } from '@modelcontextprotocol/server';
import { searchCarBrands } from '@/actions/car-brand/search';
import { carBrandFilterSchema } from '@/domain/car-brand.filter';
import type { McpAuthContext } from '@/mcp/auth-context';
import { mcpJsonResult, registerMcpTool } from '@/mcp/tools/register-tool';
import { carBrandSearchMcpInputSchema } from '@/mcp/tools/car-brand-input-schemas';

export const registerSearchCarBrandsTool = (server: McpServer, getContext: () => McpAuthContext | null, requiredScope: string): void => {
  registerMcpTool(
    server,
    'search_car_brands',
    {
      description:
        'List and search car brands with code, active status, and locale names. ' +
        'Returns { records, total } with pagination and optional text query on names.',
      inputSchema: carBrandSearchMcpInputSchema,
    },
    { getContext, scope: requiredScope },
    async (input) => {
      const filter = carBrandFilterSchema.parse(input);

      const result = await searchCarBrands(filter);

      return mcpJsonResult(result);
    },
  );
};
