import { exportInfosessions, exportInfosessionsCsv } from '@/actions/infosession/export';
import { infosessionFilterSchema } from '@/domain/infosession.filter';
import { attachmentDownloadCsvResponse, attachmentDownloadJsonResponse, badRequestResponseFromZod } from '@/api/utils';
import { withInfosessionActor } from '../with-infosession-actor';

export const GET = withInfosessionActor(async (request, _params, actor) => {
  const exportFormat = request.nextUrl.searchParams.get('exportFormat') ?? request.nextUrl.searchParams.get('format');
  if (exportFormat !== 'csv' && exportFormat !== 'json') {
    return Response.json({ code: 'invalid query parameters', errors: [{ message: 'format must be csv or json' }] }, { status: 400 });
  }
  const rawParams = Object.fromEntries(request.nextUrl.searchParams);
  delete rawParams.exportFormat;
  delete rawParams.format;
  const filter = infosessionFilterSchema.safeParse(rawParams);
  if (!filter.success) return badRequestResponseFromZod(filter);

  const stamp = new Date().toISOString().slice(0, 10);
  if (exportFormat === 'json') {
    return attachmentDownloadJsonResponse(JSON.stringify(await exportInfosessions(actor, filter.data)), `infosessions-${stamp}.json`);
  }
  return attachmentDownloadCsvResponse(await exportInfosessionsCsv(actor, filter.data), `infosessions-${stamp}.csv`);
});
