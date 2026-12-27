import { z } from 'zod';

import { readRideKilometerForm, saveRideKilometers } from '@/actions/car/ride-kilometers';
import { isFeatureFlagEnabled } from '@/actions/feature-flag/read';
import { carSharingErrorResponse } from '@/api/car-sharing/errors';
import { safeParseRequestJson } from '@/api/utils';
import { withAuth } from '@/api/with-context';
import { AnalyticsEvent } from '@/domain/analytics-event.model';
import { CAR_SHARING_FEATURE_FLAG } from '@/domain/feature-flag.model';
import { kilometerEntryContextSchema, rideKilometerRequestSchema } from '@/domain/ride-kilometers.model';
import { captureEvent } from '@/integrations/posthog';

const idSchema = z
  .string()
  .regex(/^[1-9]\d*$/)
  .transform(Number)
  .pipe(z.int().positive());
const privateResponse = { 'Cache-Control': 'private, no-store' };

export const GET = withAuth(async (request, context, session) => {
  const id = idSchema.safeParse((await context?.params)?.id);
  const view = kilometerEntryContextSchema.safeParse(new URL(request.url).searchParams.get('context'));
  if (!id.success || !view.success) return Response.json({ code: 'validation_error' }, { status: 400 });
  try {
    if (!(await isFeatureFlagEnabled(CAR_SHARING_FEATURE_FLAG))) return Response.json({ code: 'unavailable' }, { status: 404 });
    const form = await readRideKilometerForm(session.user.id, id.data, view.data, request.signal);
    if (!form) return Response.json({ code: 'unavailable' }, { status: 404 });
    return Response.json(form, { headers: privateResponse });
  } catch (error) {
    return carSharingErrorResponse(error, 'read kilometers', 'GET /api/car-sharing/reservations/[id]/kilometers');
  }
});

export const POST = withAuth(
  async (request, context, session) => {
    if (request.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase() !== 'application/json') {
      return Response.json({ code: 'invalid_content_type' }, { status: 415 });
    }
    const id = idSchema.safeParse((await context?.params)?.id);
    const parsed = await safeParseRequestJson(request);
    if (parsed.errorResponse) return parsed.errorResponse;
    const input = rideKilometerRequestSchema.safeParse(parsed.data);
    if (!id.success || !input.success) return Response.json({ code: 'validation_error' }, { status: 400 });
    try {
      if (!(await isFeatureFlagEnabled(CAR_SHARING_FEATURE_FLAG))) return Response.json({ code: 'unavailable' }, { status: 404 });
      const result = await saveRideKilometers(session.user.id, id.data, input.data);
      if (result === 'unavailable') return Response.json({ code: result }, { status: 409 });
      if (result === 'rejected') return Response.json({ code: result }, { status: 422 });
      if (result === 'unverified') return Response.json({ code: result }, { status: 502 });
      captureEvent(AnalyticsEvent.CAR_SHARING_KILOMETERS_SAVED);
      return Response.json({ status: result }, { headers: privateResponse });
    } catch (error) {
      return carSharingErrorResponse(error, 'save kilometers', 'POST /api/car-sharing/reservations/[id]/kilometers');
    }
  },
  { flushTelemetryAfterResponse: true },
);
