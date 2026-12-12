import { Permission } from '@/domain/permission.model';
import type { NextRequest } from 'next/server';
import { type IdRouteParams, getIdFromRoute, tryDeleteResource, tryReadResource, tryUpdateResource } from '@/api/utils';
import { deleteEuroNorm } from '@/actions/euro-norm/delete';
import { updateEuroNorm } from '@/actions/euro-norm/update';
import { readEuroNorm } from '@/actions/euro-norm/read';
import { withAuth, withPermission } from '@/api/with-context';

export const GET = withAuth(async (_request, context) => {
  const id = await getIdFromRoute(context as IdRouteParams);
  return tryReadResource(readEuroNorm, id);
});

export const PUT = withPermission(Permission.ADMIN, async (request: NextRequest, context) => {
  return tryUpdateResource(request, context as IdRouteParams, updateEuroNorm);
});

export const DELETE = withPermission(Permission.ADMIN, async (_request, context) => {
  const id = await getIdFromRoute(context as IdRouteParams);
  return tryDeleteResource(deleteEuroNorm, id);
});
