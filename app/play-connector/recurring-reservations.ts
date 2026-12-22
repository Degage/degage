import { z } from 'zod';
import { type RecurringReservationRequest, recurringReservationSchema } from '@/domain/recurring-reservation.model';
import { postPlayJson } from './client';
import { PlayConnectorError } from './errors';

const listQuery = `
  query getRecurringReservations($carId: Int!, $status: RecurringResStatus) {
    getRecurringReservations(carId: $carId, status: $status) {
      id status name start_period end_period start_time end_time day_of_week nr_of_weeks
    }
  }
`;

const createMutation = `
  mutation createRecurringReservation($recurringRes: RecurringResInput!, $ignoreWarning: Boolean!) {
    createRecurringReservation(recurringRes: $recurringRes, ignoreWarning: $ignoreWarning) { id status }
  }
`;

const cancelMutation = `
  mutation cancelRecurringReservation($id: Int!) {
    cancelRecurringReservation(id: $id)
  }
`;

const graphResponseSchema = z.object({ data: z.unknown(), errors: z.array(z.object({ message: z.string() })).optional() });

const activeReservationSchema = z
  .looseObject({ status: z.literal('ACTIVE') })
  .transform((row) => ({
    id: row.id,
    name: row.name,
    startDate: row.start_period,
    endDate: row.end_period,
    startTime: row.start_time,
    endTime: row.end_time,
    weekdays: row.day_of_week,
    intervalWeeks: row.nr_of_weeks,
  }))
  .pipe(recurringReservationSchema);

const activeListSchema = z.object({ getRecurringReservations: z.array(activeReservationSchema) });

const invalidResponse = () => new PlayConnectorError('fetch_failed', 'Unexpected Degapp recurring reservation response');

async function graphql(cookieHeader: string, query: string, variables: Record<string, unknown>, signal: AbortSignal) {
  const { text } = await postPlayJson('/graphql', cookieHeader, { query, variables }, signal);
  try {
    return graphResponseSchema.parse(JSON.parse(text));
  } catch {
    throw invalidResponse();
  }
}

export async function fetchActiveRecurringReservations(cookieHeader: string, carId: number, signal: AbortSignal) {
  const result = await graphql(cookieHeader, listQuery, { carId, status: 'ACTIVE' }, signal);
  const active = activeListSchema.safeParse(result.data);
  if (result.errors?.length || !active.success) throw invalidResponse();
  return active.data.getRecurringReservations;
}

export async function submitRecurringReservation(cookieHeader: string, carId: number, input: RecurringReservationRequest, signal: AbortSignal) {
  const result = await graphql(
    cookieHeader,
    createMutation,
    {
      recurringRes: {
        carid: carId,
        name: input.name,
        start_period: input.startDate,
        end_period: input.endDate,
        start_time: input.startTime,
        end_time: input.endTime,
        day_of_week: input.weekdays,
        nr_of_weeks: input.intervalWeeks,
      },
      ignoreWarning: input.skipConflicts,
    },
    signal,
  );
  if (result.errors?.some(({ message }) => message === 'Car is not available at that moment')) return 'conflict';
  return result.errors?.length ? 'rejected' : 'submitted';
}

export async function submitRecurringCancellation(cookieHeader: string, id: number, signal: AbortSignal) {
  const result = await graphql(cookieHeader, cancelMutation, { id }, signal);
  return result.errors?.length ? 'rejected' : 'submitted';
}
