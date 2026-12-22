import { Permission } from '@/domain/permission.model';
import { type NextRequest } from 'next/server';
import { searchDistricts } from '@/actions/district/search';
import { createDistrict } from '@/actions/district/create';
import { districtFilterSchema } from '@/domain/district.filter';
import { badRequestResponseFromZod, safeParseRequestJson, tryCreateResource } from '@/api/utils';
import { withAuth, withPermission } from '@/api/with-context';

export const GET = withAuth(async (request: NextRequest) => {
  const filter = districtFilterSchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if (!filter.success) {
    return badRequestResponseFromZod(filter);
  }
  return Response.json(await searchDistricts(filter.data));
});

export const POST = withPermission(Permission.ADMIN, async (request: NextRequest) => {
  const { data, errorResponse } = await safeParseRequestJson(request);
  if (errorResponse) return errorResponse;
  return tryCreateResource(createDistrict, data);
});
