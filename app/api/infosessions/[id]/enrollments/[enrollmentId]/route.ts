import * as z from 'zod';

import { removeEnrollee, updateEnrollee } from '@/actions/infosession/enrollment';
import { noContentResponse } from '@/api/utils';
import { readJsonBody, withInfosessionActor } from '../../../with-infosession-actor';

export const PATCH = withInfosessionActor(async (request, params, actor) => {
  return Response.json(
    await updateEnrollee(actor, z.uuid().parse(params.id), z.uuid().parse(params.enrollmentId), await readJsonBody(request)),
  );
});

export const DELETE = withInfosessionActor(async (_request, params, actor) => {
  await removeEnrollee(actor, z.uuid().parse(params.id), z.uuid().parse(params.enrollmentId));
  return noContentResponse();
});
