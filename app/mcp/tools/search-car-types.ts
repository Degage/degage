import type { McpServer } from '@modelcontextprotocol/server';
import { searchCarTypes } from '@/actions/car-type/search';
import type { McpAuthContext } from '@/mcp/auth-context';
import { mcpJsonResult, registerMcpTool } from '@/mcp/tools/register-tool';
import { carTypeMcpFilterSchema, carTypeSearchMcpInputSchema } from '@/mcp/tools/car-type-input-schemas';

export const registerSearchCarTypesTool = (server: McpServer, getContext: () => McpAuthContext | null, requiredScope: string): void => {
  registerMcpTool(
    server,
    'search_car_types',
    {
      description:
        'List and search car types for a given car brand and fuel type. ' +
        'brandId and fuelTypeId are required — use search_car_brands and search_fuel_types first. ' +
        'Returns { records, total } with pagination and optional text query on names.',
      inputSchema: carTypeSearchMcpInputSchema,
    },
    { getContext, scope: requiredScope },
    async (input) => {
      const filter = carTypeMcpFilterSchema.parse(input);

      const result = await searchCarTypes(filter);

      return mcpJsonResult(result);
    },
  );
};
