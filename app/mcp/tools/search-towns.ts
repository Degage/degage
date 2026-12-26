import type { McpServer } from '@modelcontextprotocol/server';
import { searchTowns } from '@/actions/town/search';
import { townFilterSchema } from '@/domain/town.filter';
import type { McpAuthContext } from '@/mcp/auth-context';
import { mcpJsonResult, registerMcpTool } from '@/mcp/tools/register-tool';
import { townSearchMcpInputSchema } from '@/mcp/tools/town-input-schemas';

const townDisplayLabel = (town: { zip: string; name: string; municipality: string }): string =>
  town.name !== town.municipality ? `${town.zip} ${town.name} (${town.municipality})` : `${town.zip} ${town.name}`;

export const registerSearchTownsTool = (server: McpServer, getContext: () => McpAuthContext | null, requiredScope: string): void => {
  registerMcpTool(
    server,
    'search_towns',
    {
      description:
        'List and search towns by zip, name, or municipality, with province and hub details. ' +
        'Returns { records, total } with pagination and optional filters.',
      inputSchema: townSearchMcpInputSchema,
    },
    { getContext, scope: requiredScope },
    async (input) => {
      const filter = townFilterSchema.parse(input);
      const result = await searchTowns(filter);
      const records = result.records.map((town) => ({
        ...town,
        displayLabel: townDisplayLabel(town),
      }));

      return mcpJsonResult({ ...result, records });
    },
  );
};
