import * as z from 'zod';

import { enrollSelf } from '@/actions/infosession/enrollment';
import { statusCodes } from '@/api/status-codes';
import { withInfosessionActor } from '../../with-infosession-actor';

export const POST = withInfosessionActor(async (_request, params, actor) => {
  const enrollmentId = await enrollSelf(actor, z.uuid().parse(params.id));
  return Response.json({ enrollmentId }, { status: statusCodes.CREATED });
});
