import type { McpServer } from '@modelcontextprotocol/server';
import { ZodError } from 'zod';
import { createSimulation } from '@/actions/simulation/create';
import { buildPublicSimulationUrl } from '@/actions/simulation/notify-simulation-result-emails';
import { type Simulation, SimulationResultCode, simulationRunInputParseSchema } from '@/domain/simulation.model';
import type { McpAuthContext } from '@/mcp/auth-context';
import { mcpTextResult, registerMcpTool } from '@/mcp/tools/register-tool';
import { simulationCreateMcpInputSchema } from '@/mcp/tools/simulation-input-schemas';

const resultCodeLabel: Record<SimulationResultCode, string> = {
  [SimulationResultCode.CATEGORY_A]: 'Category A',
  [SimulationResultCode.CATEGORY_B]: 'Category B',
  [SimulationResultCode.NOT_OK]: 'Not OK',
  [SimulationResultCode.MANUAL_REVIEW]: 'Manual review',
};

function formatEuro(value: number | null | undefined): string {
  if (value == null) return '—';
  return `€ ${value.toLocaleString('nl-BE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function buildSimulationSummary(simulation: Simulation, publicUrl: string): string {
  const lines = [
    '## Simulation result',
    '',
    `- **Result:** ${resultCodeLabel[simulation.resultCode] ?? simulation.resultCode}`,
    `- **Town:** ${simulation.town.name ?? simulation.town.id}`,
    `- **Car:** ${simulation.brand.name ?? simulation.brand.id} · ${simulation.fuelType.name ?? simulation.fuelType.id} · ${simulation.carType?.name ?? simulation.carTypeOther ?? '—'}`,
    `- **Estimated car value:** ${formatEuro(simulation.resultEstimatedCarValue)}`,
    `- **Km rate:** ${simulation.resultRoundedKmCost != null ? `€ ${simulation.resultRoundedKmCost.toFixed(2)}/km` : '—'}`,
    `- **Insurance / year:** ${formatEuro(simulation.resultInsuranceCostPerYear)}`,
    `- **Tax / year:** ${formatEuro(simulation.resultTaxCostPerYear)}`,
  ];

  if (simulation.rejectionReason) {
    lines.push(`- **Rejection reason:** ${simulation.rejectionReason}`);
  }

  if (simulation.error) {
    lines.push(`- **Engine error:** ${simulation.error}`);
  }

  lines.push(
    '',
    `**Public simulation link:** ${publicUrl}`,
    '',
    'Full simulation JSON:',
    '```json',
    JSON.stringify(simulation, null, 2),
    '```',
  );

  return lines.join('\n');
}

export const registerCreateSimulationTool = (server: McpServer, getContext: () => McpAuthContext | null, requiredScope: string): void => {
  registerMcpTool(
    server,
    'create_simulation',
    {
      description:
        'Run and persist a car eligibility simulation. ' +
        'Requires town, brand, fuel type, and car type (or carTypeOther) as { id, name } objects — use search_towns, search_car_brands, search_fuel_types, and search_car_types first. ' +
        'Returns a human-readable summary, a public result link, and the full simulation JSON.',
      inputSchema: simulationCreateMcpInputSchema,
    },
    { getContext, scope: requiredScope },
    async (input) => {
      try {
        const validated = simulationRunInputParseSchema.parse(input);

        const simulation = await createSimulation(validated);

        if (!simulation.id) {
          return mcpTextResult('Simulation was not saved.', true);
        }

        const publicUrl = buildPublicSimulationUrl(simulation.id);

        return mcpTextResult(buildSimulationSummary(simulation, publicUrl));
      } catch (error) {
        if (error instanceof ZodError) {
          return mcpTextResult(JSON.stringify({ code: 'validation_error', errors: error.issues }, null, 2), true);
        }

        throw error;
      }
    },
  );
};
