import * as z from 'zod';

import { completeInfosession } from '@/actions/infosession/enrollment';
import { readJsonBody, withInfosessionActor } from '../../with-infosession-actor';

export const POST = withInfosessionActor(async (request, params, actor) => {
  return Response.json(await completeInfosession(actor, z.uuid().parse(params.id), await readJsonBody(request)));
});
