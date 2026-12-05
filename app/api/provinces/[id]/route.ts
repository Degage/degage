import { Permission } from '@/domain/permission.model';
import type { NextRequest } from 'next/server';
import { type IdRouteParams, getIdFromRoute, tryDeleteResource, tryReadResource, tryUpdateResource } from '@/api/utils';
import { deleteProvince } from '@/actions/province/delete';
import { updateProvince } from '@/actions/province/update';
import { readProvince } from '@/actions/province/read';
import { withAuth, withPermission } from '@/api/with-context';

export const GET = withAuth(async (_request, context) => {
  const id = await getIdFromRoute(context as IdRouteParams);
  return tryReadResource(readProvince, id);
});

export const PUT = withPermission(Permission.ADMIN, async (request: NextRequest, context) => {
  return tryUpdateResource(request, context as IdRouteParams, updateProvince);
});

export const DELETE = withPermission(Permission.ADMIN, async (_request, context) => {
  const id = await getIdFromRoute(context as IdRouteParams);
  return tryDeleteResource(deleteProvince, id);
});
