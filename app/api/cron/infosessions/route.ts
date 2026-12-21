import { unauthorizedCronResponse } from '@/api/cron/authorize';
import { withPublic } from '@/api/with-context';
import { statusCodes } from '@/api/status-codes';
import { runInfosessionScheduledJobs } from '@/actions/infosession/scheduled';
import { logger } from '@/lib/logger';

export const runtime = 'nodejs';
export const maxDuration = 300;

export const GET = withPublic(async (request) => {
  const unauthorized = unauthorizedCronResponse(request);
  if (unauthorized) return unauthorized;

  try {
    return Response.json(await runInfosessionScheduledJobs());
  } catch (error) {
    logger.exception(error, { route: 'cron-infosessions' });
    return Response.json(
      { code: 'internal_error', errors: [{ message: 'An unexpected error occurred' }] },
      { status: statusCodes.INTERNAL_SERVER_ERROR },
    );
  }
});
