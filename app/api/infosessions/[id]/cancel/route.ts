import * as z from 'zod';

import { cancelInfosession } from '@/actions/infosession/manage';
import { readJsonBody, withInfosessionActor } from '../../with-infosession-actor';

export const POST = withInfosessionActor(async (request, params, actor) => {
  return Response.json(await cancelInfosession(actor, z.uuid().parse(params.id), await readJsonBody(request)));
});
