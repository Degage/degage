import { Permission } from '@/domain/permission.model';
import type { NextRequest } from 'next/server';
import { type IdRouteParams, getIdFromRoute, tryDeleteResource, tryReadResource, tryUpdateResource } from '@/api/utils';
import { deleteContract } from '@/actions/contract/delete';
import { updateContract } from '@/actions/contract/update';
import { readContract } from '@/actions/contract/read';
import { withPermission } from '@/api/with-context';

export const GET = withPermission(Permission.ADMIN, async (_request, context) => {
  const id = await getIdFromRoute(context as IdRouteParams);
  return tryReadResource(readContract, id);
});

export const PUT = withPermission(Permission.ADMIN, async (request: NextRequest, context) => {
  return tryUpdateResource(request, context as IdRouteParams, updateContract);
});

export const DELETE = withPermission(Permission.ADMIN, async (_request, context) => {
  const id = await getIdFromRoute(context as IdRouteParams);
  return tryDeleteResource(deleteContract, id);
});
