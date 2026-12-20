import { Permission } from '@/domain/permission.model';
import type { NextRequest } from 'next/server';
import { type IdRouteParams, getIdFromRoute, tryDeleteResource, tryReadResource, tryUpdateResource } from '@/api/utils';
import { deleteDistrict } from '@/actions/district/delete';
import { readDistrict } from '@/actions/district/read';
import { updateDistrict } from '@/actions/district/update';
import { withAuth, withPermission } from '@/api/with-context';

export const GET = withAuth(async (_request, context) => {
  const id = await getIdFromRoute(context as IdRouteParams);
  return tryReadResource(readDistrict, id);
});

export const PUT = withPermission(Permission.ADMIN, async (request: NextRequest, context) => {
  return tryUpdateResource(request, context as IdRouteParams, updateDistrict);
});

export const DELETE = withPermission(Permission.ADMIN, async (_request, context) => {
  const id = await getIdFromRoute(context as IdRouteParams);
  return tryDeleteResource(deleteDistrict, id);
});
