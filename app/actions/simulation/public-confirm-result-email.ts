import * as z from 'zod';
import { readSimulation } from '@/actions/simulation/read';
import { updateSimulation } from '@/actions/simulation/update';
import { isQualifyingSimulationResult } from '@/domain/simulation.model';

const publicConfirmResultEmailBodySchema = z
  .object({
    id: z.uuid(),
    email: z.string().email(),
  })
  .strict();

export async function publicConfirmResultEmail(body: unknown): Promise<void> {
  const parsed = publicConfirmResultEmailBodySchema.parse(body);
  const simulation = await readSimulation(parsed.id);
  if (!isQualifyingSimulationResult(simulation.resultCode) || simulation.error != null) {
    return;
  }
  await updateSimulation({ id: parsed.id, email: parsed.email });
}
