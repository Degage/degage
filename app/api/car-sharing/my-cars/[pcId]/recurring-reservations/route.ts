import { type NextRequest } from 'next/server';
import { z } from 'zod';
import { cancelRecurringReservation, createRecurringReservation, listRecurringReservations } from '@/actions/car/recurring-reservations';
import { isFeatureFlagEnabled } from '@/actions/feature-flag/read';
import { carSharingErrorResponse } from '@/api/car-sharing/errors';
import { safeParseRequestJson } from '@/api/utils';
import { withAuth } from '@/api/with-context';
import { carPcIdSchema } from '@/domain/car-search.model';
import { CAR_SHARING_FEATURE_FLAG } from '@/domain/feature-flag.model';
import { recurringReservationRequestSchema } from '@/domain/recurring-reservation.model';

const route = '/api/car-sharing/my-cars/[pcId]/recurring-reservations';
const privateHeaders = { 'Cache-Control': 'private, no-store' };
const failureStatus = { unavailable: 404, conflict: 409, invalid: 400, rejected: 422, unconfirmed: 502 } as const;

function withRecurringRoute(handle: (request: NextRequest, userId: string, carId: number) => Promise<Response>) {
  return withAuth(async (request, context, session) => {
    const car = carPcIdSchema.safeParse((await context?.params)?.pcId);
    if (!car.success) return Response.json({ code: 'validation_error' }, { status: 400 });
    try {
      if (!(await isFeatureFlagEnabled(CAR_SHARING_FEATURE_FLAG))) return Response.json({ code: 'unavailable' }, { status: 404 });
      return await handle(request, session.user.id, car.data);
    } catch (error) {
      return carSharingErrorResponse(error, 'recurring reservations', `${request.method} ${route}`);
    }
  });
}

export const GET = withRecurringRoute(async (request, userId, carId) => {
  const reservations = await listRecurringReservations(userId, carId, request.signal);
  if (!reservations) return Response.json({ code: 'unavailable' }, { status: 404 });
  return Response.json({ reservations }, { headers: privateHeaders });
});

type MutationResult = Awaited<ReturnType<typeof createRecurringReservation | typeof cancelRecurringReservation>>;

function recurringMutation<Input>(schema: z.ZodType<Input>, mutate: (userId: string, carId: number, input: Input) => Promise<MutationResult>) {
  return withRecurringRoute(async (request, userId, carId) => {
    if (request.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase() !== 'application/json') {
      return Response.json({ code: 'invalid_content_type' }, { status: 415 });
    }
    const parsed = await safeParseRequestJson(request);
    if (parsed.errorResponse) return parsed.errorResponse;
    const input = schema.safeParse(parsed.data);
    if (!input.success) return Response.json({ code: 'validation_error' }, { status: 400 });

    const result = await mutate(userId, carId, input.data);
    if (result === 'saved' || result === 'cancelled') return Response.json({ status: result }, { headers: privateHeaders });
    return Response.json({ code: result }, { status: failureStatus[result] });
  });
}

export const POST = recurringMutation(recurringReservationRequestSchema, createRecurringReservation);
export const DELETE = recurringMutation(z.strictObject({ id: z.int().positive() }), (userId, carId, { id }) =>
  cancelRecurringReservation(userId, carId, id),
);
