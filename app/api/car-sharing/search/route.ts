import { searchAvailableCars } from '@/actions/car/search';
import { carSharingErrorResponse } from '@/api/car-sharing/errors';
import { statusCodes } from '@/api/status-codes';
import { safeParseRequestJson } from '@/api/utils';
import { withAuth } from '@/api/with-context';
import { getRequestId } from '@/context/request-context';
import { AnalyticsEvent } from '@/domain/analytics-event.model';
import { carSearchPeriodSchema } from '@/domain/car-search.model';
import { PLAY_TIME_ZONE } from '@/domain/play-connector.model';
import { captureEvent } from '@/integrations/posthog';

export const POST = withAuth(
  async (request, _context, session) => {
    const parsed = await safeParseRequestJson(request);
    if (parsed.errorResponse) return parsed.errorResponse;
    const period = carSearchPeriodSchema.safeParse(parsed.data);
    if (!period.success) {
      return Response.json({ code: 'validation_error', errors: period.error.issues }, { status: statusCodes.BAD_REQUEST });
    }

    const searchId = getRequestId();
    const searchProperties = {
      search_id: searchId,
      from_local: period.data.from,
      until_local: period.data.until,
      time_zone: PLAY_TIME_ZONE,
      result_limit: period.data.limit,
    };
    try {
      const cars = await searchAvailableCars(session.user.id, period.data, request.signal);
      const availableCars = cars.filter((car) => car.isAvailable);
      captureEvent(AnalyticsEvent.CAR_SHARING_SEARCH, {
        ...searchProperties,
        outcome: 'succeeded',
        available_result_count: availableCars.length,
        nearest_available_km_floor: availableCars.length ? Math.floor(Math.min(...availableCars.map((car) => car.distanceKm))) : null,
      });
      return Response.json({ cars, searchId });
    } catch (error) {
      captureEvent(AnalyticsEvent.CAR_SHARING_SEARCH, { ...searchProperties, outcome: 'failed' });
      return carSharingErrorResponse(error, 'search', 'POST /api/car-sharing/search');
    }
  },
  { flushTelemetryAfterResponse: true },
);
