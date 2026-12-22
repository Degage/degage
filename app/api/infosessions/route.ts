import { createInfosession, searchInfosessionsForActor } from '@/actions/infosession/manage';
import { infosessionFilterSchema } from '@/domain/infosession.filter';
import { badRequestResponseFromZod } from '@/api/utils';
import { statusCodes } from '@/api/status-codes';
import { readJsonBody, withInfosessionActor } from './with-infosession-actor';

export const GET = withInfosessionActor(async (request, _params, actor) => {
  const filter = infosessionFilterSchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if (!filter.success) return badRequestResponseFromZod(filter);
  return Response.json(await searchInfosessionsForActor(actor, filter.data));
});

export const POST = withInfosessionActor(async (request, _params, actor) => {
  const created = await createInfosession(actor, await readJsonBody(request));
  return Response.json(created, { status: statusCodes.CREATED });
});
