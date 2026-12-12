import { searchAvailableCars } from '@/actions/car/search';
import { carSharingErrorResponse } from '@/api/car-sharing/errors';
import { statusCodes } from '@/api/status-codes';
import { safeParseRequestJson } from '@/api/utils';
import { withAuth } from '@/api/with-context';
import { carSearchPeriodSchema } from '@/domain/car-search.model';

export const POST = withAuth(async (request, _context, session) => {
  const parsed = await safeParseRequestJson(request);
  if (parsed.errorResponse) return parsed.errorResponse;
  const period = carSearchPeriodSchema.safeParse(parsed.data);
  if (!period.success) {
    return Response.json({ code: 'validation_error', errors: period.error.issues }, { status: statusCodes.BAD_REQUEST });
  }

  try {
    const cars = await searchAvailableCars(session.user.id, period.data);
    return Response.json({ cars });
  } catch (error) {
    return carSharingErrorResponse(error, 'search', 'POST /api/car-sharing/search');
  }
});
