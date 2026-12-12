import { Permission } from '@/domain/permission.model';
import { type NextRequest } from 'next/server';
import { searchInsurers } from '@/actions/insurer/search';
import { createInsurer } from '@/actions/insurer/create';
import { insurerFilterSchema } from '@/domain/insurer.filter';
import { badRequestResponseFromZod, safeParseRequestJson, tryCreateResource } from '@/api/utils';
import { withAuth, withPermission } from '@/api/with-context';

export const GET = withAuth(async (request: NextRequest) => {
  const filter = insurerFilterSchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if (!filter.success) {
    return badRequestResponseFromZod(filter);
  }

  const result = await searchInsurers(filter.data);
  return Response.json(result);
});

export const POST = withPermission(Permission.ADMIN, async (request: NextRequest) => {
  const { data, errorResponse } = await safeParseRequestJson(request);
  if (errorResponse) return errorResponse;
  return tryCreateResource(createInsurer, data);
});
