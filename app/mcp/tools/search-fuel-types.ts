import type { McpServer } from '@modelcontextprotocol/server';
import { searchFuelTypes } from '@/actions/fuel-type/search';
import { fuelTypeFilterSchema } from '@/domain/fuel-type.filter';
import type { McpAuthContext } from '@/mcp/auth-context';
import { mcpJsonResult, registerMcpTool } from '@/mcp/tools/register-tool';
import { fuelTypeSearchMcpInputSchema } from '@/mcp/tools/fuel-type-input-schemas';

export const registerSearchFuelTypesTool = (server: McpServer, getContext: () => McpAuthContext | null, requiredScope: string): void => {
  registerMcpTool(
    server,
    'search_fuel_types',
    {
      description:
        'List and search fuel types (e.g. petrol, diesel, electric) with code, price, CO₂ contribution, and display order. ' +
        'Returns { records, total } with pagination and optional text query on names.',
      inputSchema: fuelTypeSearchMcpInputSchema,
    },
    { getContext, scope: requiredScope },
    async (input) => {
      const filter = fuelTypeFilterSchema.parse(input);

      const result = await searchFuelTypes(filter);

      return mcpJsonResult(result);
    },
  );
};
