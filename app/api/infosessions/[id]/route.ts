import * as z from 'zod';

import { deleteInfosession, readInfosessionForActor, updateInfosession } from '@/actions/infosession/manage';
import { noContentResponse } from '@/api/utils';
import { readJsonBody, withInfosessionActor } from '../with-infosession-actor';

const idSchema = z.uuid();

export const GET = withInfosessionActor(async (_request, params, actor) => {
  return Response.json(await readInfosessionForActor(actor, idSchema.parse(params.id)));
});

export const PUT = withInfosessionActor(async (request, params, actor) => {
  return Response.json(await updateInfosession(actor, idSchema.parse(params.id), await readJsonBody(request)));
});

export const DELETE = withInfosessionActor(async (_request, params, actor) => {
  await deleteInfosession(actor, idSchema.parse(params.id));
  return noContentResponse();
});
