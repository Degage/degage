import { Permission } from '@/domain/permission.model';
import type { NextRequest } from 'next/server';
import { type IdRouteParams, getIdFromRoute, tryDeleteResource, tryReadResource, tryUpdateResource } from '@/api/utils';
import { deleteDocumentationGroup } from '@/actions/documentation-group/delete';
import { updateDocumentationGroup } from '@/actions/documentation-group/update';
import { readDocumentationGroup } from '@/actions/documentation-group/read';
import { withAuth, withPermission } from '@/api/with-context';

export const GET = withAuth(async (_request, context) => {
  const id = await getIdFromRoute(context as IdRouteParams);
  return tryReadResource(readDocumentationGroup, id);
});

export const PUT = withPermission(Permission.ADMIN, async (request: NextRequest, context) => {
  return tryUpdateResource(request, context as IdRouteParams, updateDocumentationGroup);
});

export const DELETE = withPermission(Permission.ADMIN, async (_request, context) => {
  const id = await getIdFromRoute(context as IdRouteParams);
  return tryDeleteResource(deleteDocumentationGroup, id);
});
