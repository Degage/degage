import { Permission } from '@/domain/permission.model';
import type { NextRequest } from 'next/server';
import { IdRouteParams, getIdFromRoute, tryDeleteResource, tryReadResource, tryUpdateResource } from '@/api/utils';
import { deleteInsurancePriceBenchmark } from '@/actions/insurance-price-benchmark/delete';
import { updateInsurancePriceBenchmark } from '@/actions/insurance-price-benchmark/update';
import { readInsurancePriceBenchmark } from '@/actions/insurance-price-benchmark/read';
import { withPermission } from '@/api/with-context';

export const GET = withPermission(Permission.ADMIN, async (request: NextRequest, context?: { params: Promise<Record<string, string>> }) => {
  const id = await getIdFromRoute(context as IdRouteParams);
  return tryReadResource(readInsurancePriceBenchmark, id);
});

export const PUT = withPermission(Permission.ADMIN, async (request: NextRequest, context?: { params: Promise<Record<string, string>> }) => {
  return tryUpdateResource(request, context as IdRouteParams, updateInsurancePriceBenchmark);
});

export const DELETE = withPermission(Permission.ADMIN, async (request: NextRequest, context?: { params: Promise<Record<string, string>> }) => {
  const id = await getIdFromRoute(context as IdRouteParams);
  return tryDeleteResource(deleteInsurancePriceBenchmark, id);
});
