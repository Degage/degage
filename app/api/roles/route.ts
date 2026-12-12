import type { NextRequest } from 'next/server';
import { createRole } from '@/actions/role/create';
import { searchRoles } from '@/actions/role/search';
import { badRequestResponseFromZod, safeParseRequestJson, tryCreateResource } from '@/api/utils';
import { withPermission } from '@/api/with-context';
import { roleFilterSchema } from '@/domain/role.filter';
import { Permission } from '@/domain/permission.model';

export const GET = withPermission(Permission.ADMIN, async (request: NextRequest) => {
  const filter = roleFilterSchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if (!filter.success) {
    return badRequestResponseFromZod(filter);
  }
  const result = await searchRoles(filter.data);
  return Response.json(result);
});

export const POST = withPermission(Permission.ADMIN, async (request: NextRequest) => {
  const { data, errorResponse } = await safeParseRequestJson(request);
  if (errorResponse) return errorResponse;
  return tryCreateResource(createRole, data);
});
