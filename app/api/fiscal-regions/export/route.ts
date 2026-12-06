import { Permission } from '@/domain/permission.model';
import { type NextRequest } from 'next/server';
import { exportFiscalRegions, exportFiscalRegionsCsv } from '@/actions/fiscal-region/export';
import { fiscalRegionFilterSchema } from '@/domain/fiscal-region.filter';
import { attachmentDownloadCsvResponse, attachmentDownloadJsonResponse, badRequestResponseFromZod } from '@/api/utils';
import { withPermission } from '@/api/with-context';

export const GET = withPermission(Permission.ADMIN, async (request: NextRequest) => {
  const exportFormat = request.nextUrl.searchParams.get('exportFormat') ?? request.nextUrl.searchParams.get('format');
  if (exportFormat !== 'csv' && exportFormat !== 'json') {
    return Response.json({ code: 'invalid query parameters', errors: [{ message: 'format must be csv or json' }] }, { status: 400 });
  }

  const rawParams = Object.fromEntries(request.nextUrl.searchParams);
  delete rawParams.exportFormat;
  delete rawParams.format;

  const filter = fiscalRegionFilterSchema.safeParse(rawParams);
  if (!filter.success) {
    return badRequestResponseFromZod(filter);
  }

  const stamp = new Date().toISOString().slice(0, 10);
  if (exportFormat === 'json') {
    return attachmentDownloadJsonResponse(JSON.stringify(await exportFiscalRegions(filter.data)), `fiscal-regions-${stamp}.json`);
  }

  return attachmentDownloadCsvResponse(await exportFiscalRegionsCsv(filter.data), `fiscal-regions-${stamp}.csv`);
});
