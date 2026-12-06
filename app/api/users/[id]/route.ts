import type { NextRequest } from 'next/server';
import { readUser } from '@/actions/user/read';
import { updateUser } from '@/actions/user/update';
import { statusCodes } from '@/api/status-codes';
import { type IdRouteParams, getStringIdFromRoute, responseFromCaughtError, safeParseRequestJson, tryReadResource } from '@/api/utils';
import { withPermission } from '@/api/with-context';
import { Permission } from '@/domain/permission.model';
import { User } from '@/domain/user.model';

export const GET = withPermission(Permission.ADMIN, async (_request, context) => {
  const id = await getStringIdFromRoute(context as IdRouteParams);
  return tryReadResource(readUser, id);
});

export const PUT = withPermission(Permission.ADMIN, async (request: NextRequest, context, _session, access) => {
  const id = await getStringIdFromRoute(context as IdRouteParams);
  const { data, errorResponse } = await safeParseRequestJson(request);
  if (errorResponse) return errorResponse;
  if ((data as { id?: string }).id !== id) {
    return Response.json(
      { code: 'id_mismatch', errors: [{ message: 'id in body does not match id in path' }] },
      { status: statusCodes.BAD_REQUEST },
    );
  }
  try {
    await updateUser(data as User, access);
    return new Response(null, { status: statusCodes.NO_CONTENT });
  } catch (error) {
    return (
      responseFromCaughtError(error) ??
      Response.json(
        { code: 'internal_error', errors: [{ message: 'An unexpected error occurred' }] },
        { status: statusCodes.INTERNAL_SERVER_ERROR },
      )
    );
  }
});
