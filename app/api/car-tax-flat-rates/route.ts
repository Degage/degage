import { Permission } from '@/domain/permission.model';
import { type NextRequest } from 'next/server';
import { searchCarTaxFlatRates } from '@/actions/car-tax-flat-rate/search';
import { carTaxFlatRateFilterSchema } from '@/domain/car-tax-flat-rate.filter';
import { badRequestResponseFromZod } from '@/api/utils';
import { withPermission } from '@/api/with-context';

export const GET = withPermission(Permission.ADMIN, async (request: NextRequest) => {
  const filter = carTaxFlatRateFilterSchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if (!filter.success) {
    return badRequestResponseFromZod(filter);
  }

  const result = await searchCarTaxFlatRates(filter.data);
  return Response.json(result);
});
