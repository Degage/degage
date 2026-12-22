import { runInfosessionPostImport } from '@/actions/infosession/post-import';
import { withInfosessionActor } from '../with-infosession-actor';

export const maxDuration = 300;

export const POST = withInfosessionActor(async (request, _params, actor) => {
  const params = request.nextUrl.searchParams;
  const report = await runInfosessionPostImport(actor, {
    dryRun: params.get('dryRun') !== 'false',
    includeHostNotices: params.get('includeHostNotices') === 'true',
  });
  return Response.json(report);
});
