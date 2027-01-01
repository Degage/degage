import * as z from 'zod';

import {
  cancelReservation,
  decideReservation,
  incomingReservations,
  requestReservation,
  reservationsInWindow,
  reservationsNeedingAttention,
  reservationsWithKilometers,
  upcomingReservations,
} from '@/actions/car/reservations';
import { isFeatureFlagEnabled } from '@/actions/feature-flag/read';
import { withAuth } from '@/api/with-context';
import { responseFromCaughtError, safeParseRequestJson } from '@/api/utils';
import { AnalyticsEvent } from '@/domain/analytics-event.model';
import { CAR_SHARING_FEATURE_FLAG } from '@/domain/feature-flag.model';
import {
  RESERVATION_TIMEOUT_MS,
  reservationCancellationSchema,
  reservationDecisionSchema,
  reservationRequestSchema,
} from '@/domain/ride.model';
import { captureEvent } from '@/integrations/posthog';
import { logger } from '@/lib/logger';

const windowSchema = z
  .object({ from: z.iso.datetime(), until: z.iso.datetime() })
  .transform(({ from, until }) => ({ from: new Date(from), until: new Date(until) }))
  .refine(({ from, until }) => from < until);

export const GET = withAuth(async (request, _context, session) => {
  try {
    const query = new URL(request.url).searchParams;
    if (query.get('view') === 'calendar') {
      const window = windowSchema.safeParse(Object.fromEntries(query));
      if (!window.success) return Response.json({ code: 'validation_error' }, { status: 400 });
      const reservations = await reservationsInWindow(session.user.id, window.data.from, window.data.until);
      return Response.json({ reservations }, { headers: { 'Cache-Control': 'private, no-store' } });
    }
    const page = Number(query.get('page') ?? 1);
    if (!Number.isSafeInteger(page) || page < 1) return Response.json({ code: 'validation_error' }, { status: 400 });
    const view = query.get('view');
    if (view === 'incoming') {
      const result = await incomingReservations(session.user.id, page, request.signal);
      return Response.json(result, { headers: { 'Cache-Control': 'private, no-store' } });
    }
    if (view === 'owned-attention' || view === 'recorded') {
      if (!(await isFeatureFlagEnabled(CAR_SHARING_FEATURE_FLAG))) return Response.json({ code: 'unavailable' }, { status: 404 });
      const signal = AbortSignal.any([request.signal, AbortSignal.timeout(RESERVATION_TIMEOUT_MS)]);
      const result =
        view === 'owned-attention'
          ? await reservationsNeedingAttention(session.user.id, page, signal, 'owned')
          : await reservationsWithKilometers(session.user.id, page, signal);
      return Response.json(result, { headers: { 'Cache-Control': 'private, no-store' } });
    }
    const result =
      view === 'attention'
        ? await reservationsNeedingAttention(session.user.id, page, request.signal)
        : await upcomingReservations(session.user.id, view === 'next', page);
    return Response.json(result, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    const mapped = responseFromCaughtError(error);
    if (mapped) return mapped;
    logger.exception(error, { route: 'GET /api/car-sharing/reservations' });
    return Response.json({ code: 'reservations_unavailable' }, { status: 502 });
  }
});

type MutationResult =
  | 'requested'
  | 'confirmed'
  | 'cancelled'
  | 'accepted'
  | 'declined'
  | 'unavailable'
  | 'unverified'
  | 'rejected'
  | { existingStatus: 'requested' | 'confirmed' };

function reservationMutation<Input>(
  schema: z.ZodType<Input>,
  mutate: (userId: string, input: Input) => Promise<MutationResult>,
  method: 'POST' | 'DELETE' | 'PATCH',
  event?: AnalyticsEvent,
  eventProperties?: (input: Input) => Record<string, string | undefined>,
) {
  return withAuth(
    async (request, _context, session) => {
      const contentType = request.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase();
      if (contentType !== 'application/json') {
        return Response.json({ code: 'invalid_content_type' }, { status: 415 });
      }
      const parsed = await safeParseRequestJson(request);
      if (parsed.errorResponse) return parsed.errorResponse;
      const input = schema.safeParse(parsed.data);
      if (!input.success) return Response.json({ code: 'validation_error' }, { status: 400 });

      const properties = eventProperties?.(input.data);
      const trackOutcome = (outcome: string) => {
        if (event) captureEvent(event, { ...properties, outcome });
      };
      try {
        const result = await mutate(session.user.id, input.data);
        if (typeof result === 'object') {
          trackOutcome('already_exists');
          return Response.json({ status: result.existingStatus }, { status: 201 });
        }
        trackOutcome(result);
        if (result === 'unavailable') return Response.json({ code: result }, { status: 409 });
        if (result === 'rejected') return Response.json({ code: result }, { status: 422 });
        if (result === 'unverified') return Response.json({ code: result }, { status: 502 });
        return Response.json({ status: result }, { status: method === 'POST' ? 201 : 200 });
      } catch (error) {
        trackOutcome('failed');
        const mapped = responseFromCaughtError(error);
        if (mapped) return mapped;
        logger.exception(error, { route: `${method} /api/car-sharing/reservations` });
        return Response.json({ code: 'reservations_unavailable' }, { status: 502 });
      }
    },
    { flushTelemetryAfterResponse: true },
  );
}

export const POST = reservationMutation(
  reservationRequestSchema,
  requestReservation,
  'POST',
  AnalyticsEvent.CAR_SHARING_RESERVATION,
  ({ searchId }) => ({
    search_id: searchId,
  }),
);
export const DELETE = reservationMutation(
  reservationCancellationSchema,
  cancelReservation,
  'DELETE',
  AnalyticsEvent.CAR_SHARING_CANCELLATION,
  ({ reason }) => ({
    reason,
  }),
);

export const PATCH = reservationMutation(reservationDecisionSchema, decideReservation, 'PATCH');
