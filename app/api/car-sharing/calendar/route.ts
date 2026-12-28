import { syncCarCalendar } from '@/actions/car/calendar';
import { carSharingErrorResponse } from '@/api/car-sharing/errors';
import { statusCodes } from '@/api/status-codes';
import { safeParseRequestJson } from '@/api/utils';
import { withAuth } from '@/api/with-context';
import { carCalendarRequestSchema } from '@/domain/car-calendar.model';

export const POST = withAuth(async (request, _context, session) => {
  const parsed = await safeParseRequestJson(request);
  if (parsed.errorResponse) return parsed.errorResponse;
  const body = carCalendarRequestSchema.safeParse(parsed.data);
  if (!body.success) {
    return Response.json({ code: 'validation_error', errors: body.error.issues }, { status: statusCodes.BAD_REQUEST });
  }

  try {
    const calendar = await syncCarCalendar(session.user.id, body.data, request.signal);
    return Response.json(calendar);
  } catch (error) {
    return carSharingErrorResponse(error, 'calendar', 'POST /api/car-sharing/calendar');
  }
});
