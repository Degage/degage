import { statusCodes } from '@/api/status-codes';
import { responseFromCaughtError } from '@/api/utils';
import { PlayConnectorActionError } from '@/domain/play-connector.errors';
import { logger } from '@/lib/logger';
import { PlayConnectorError } from '@/play-connector/errors';

export const carSharingErrorResponse = (error: unknown, action: string, route: string): Response => {
  const mapped = responseFromCaughtError(error);
  if (mapped) return mapped;
  if (error instanceof PlayConnectorActionError) {
    logger.error(`[car-sharing] ${action} failed`, { code: error.code, message: error.message });
    const status =
      error.code === 'not_configured' || error.code === 'credentials_invalid' ? statusCodes.BAD_REQUEST : statusCodes.INTERNAL_SERVER_ERROR;
    return Response.json({ code: error.code, errors: [{ message: error.message }] }, { status });
  }
  if (error instanceof PlayConnectorError) {
    logger.error(`[car-sharing] ${action} failed`, { code: error.code, message: error.message });
    return Response.json({ code: error.code, errors: [{ message: error.message }] }, { status: statusCodes.INTERNAL_SERVER_ERROR });
  }
  logger.exception(error, { route });
  return Response.json(
    { code: 'internal_error', errors: [{ message: 'An unexpected error occurred' }] },
    { status: statusCodes.INTERNAL_SERVER_ERROR },
  );
};
