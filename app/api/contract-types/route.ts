import { Permission } from '@/domain/permission.model';
import { type NextRequest } from 'next/server';
import { searchContractTypes } from '@/actions/contract-type/search';
import { createContractType } from '@/actions/contract-type/create';
import { contractTypeFilterSchema } from '@/domain/contract-type.filter';
import { badRequestResponseFromZod, safeParseRequestJson, tryCreateResource } from '@/api/utils';
import { withPermission } from '@/api/with-context';

export const GET = withPermission(Permission.ADMIN, async (request: NextRequest) => {
  const filter = contractTypeFilterSchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if (!filter.success) {
    return badRequestResponseFromZod(filter);
  }

  const result = await searchContractTypes(filter.data);
  return Response.json(result);
});

export const POST = withPermission(Permission.ADMIN, async (request: NextRequest) => {
  const { data, errorResponse } = await safeParseRequestJson(request);
  if (errorResponse) return errorResponse;
  return tryCreateResource(createContractType, data);
});
