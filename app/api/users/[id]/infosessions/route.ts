import * as z from 'zod';

import { listInfosessionHistoryForUser } from '@/actions/infosession/enrollment';
import { withInfosessionActor } from '@/api/infosessions/with-infosession-actor';

export const GET = withInfosessionActor(async (_request, params, actor) => {
  return Response.json(await listInfosessionHistoryForUser(actor, z.string().min(1).parse(params.id)));
});
