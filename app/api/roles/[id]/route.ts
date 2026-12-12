import type { NextRequest } from 'next/server';
import { deleteRole } from '@/actions/role/delete';
import { readRole } from '@/actions/role/read';
import { updateRole } from '@/actions/role/update';
import {
  type IdRouteParams,
  getIdFromRoute,
  responseFromCaughtError,
  safeParseRequestJson,
  tryDeleteResource,
  tryReadResource,
} from '@/api/utils';
import { statusCodes } from '@/api/status-codes';
import { withPermission } from '@/api/with-context';
import { Permission } from '@/domain/permission.model';

export const GET = withPermission(Permission.ADMIN, async (_request, context) => {
  const id = await getIdFromRoute(context as IdRouteParams);
  return tryReadResource(readRole, id);
});

export const PUT = withPermission(Permission.ADMIN, async (request: NextRequest, context) => {
  const id = await getIdFromRoute(context as IdRouteParams);
  const { data, errorResponse } = await safeParseRequestJson(request);
  if (errorResponse) return errorResponse;
  if ((data as { id?: string }).id !== id) {
    return Response.json(
      { code: 'id_mismatch', errors: [{ message: 'id in body does not match id in path' }] },
      { status: statusCodes.BAD_REQUEST },
    );
  }
  try {
    const updated = await updateRole(data as Parameters<typeof updateRole>[0]);
    return Response.json(updated);
  } catch (error) {
    return (
      responseFromCaughtError(error) ??
      Response.json({ code: 'internal_error', errors: [{ message: 'An unexpected error occurred' }] }, { status: 500 })
    );
  }
});

export const DELETE = withPermission(Permission.ADMIN, async (_request, context) => {
  const id = await getIdFromRoute(context as IdRouteParams);
  return tryDeleteResource(deleteRole, id);
});
