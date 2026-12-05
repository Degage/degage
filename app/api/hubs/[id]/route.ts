import { Permission } from '@/domain/permission.model';
import type { NextRequest } from 'next/server';
import { IdRouteParams, getIdFromRoute, tryDeleteResource, tryReadResource, tryUpdateResource } from '@/api/utils';
import { deleteHub } from '@/actions/hub/delete';
import { updateHub } from '@/actions/hub/update';
import { readHub } from '@/actions/hub/read';
import { withPermission } from '@/api/with-context';

export const GET = withPermission(Permission.ADMIN, async (request: NextRequest, context?: { params: Promise<Record<string, string>> }) => {
  const id = await getIdFromRoute(context as IdRouteParams);
  return tryReadResource(readHub, id);
});

export const PUT = withPermission(Permission.ADMIN, async (request: NextRequest, context?: { params: Promise<Record<string, string>> }) => {
  return tryUpdateResource(request, context as IdRouteParams, updateHub);
});

export const DELETE = withPermission(Permission.ADMIN, async (request: NextRequest, context?: { params: Promise<Record<string, string>> }) => {
  const id = await getIdFromRoute(context as IdRouteParams);
  return tryDeleteResource(deleteHub, id);
});
