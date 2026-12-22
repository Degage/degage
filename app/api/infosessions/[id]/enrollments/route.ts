import * as z from 'zod';

import { addEnrollee, listEnrollees } from '@/actions/infosession/enrollment';
import { statusCodes } from '@/api/status-codes';
import { readJsonBody, withInfosessionActor } from '../../with-infosession-actor';

export const GET = withInfosessionActor(async (request, params, actor) => {
  const includeCancelled = request.nextUrl.searchParams.get('includeCancelled') === 'true';
  return Response.json(await listEnrollees(actor, z.uuid().parse(params.id), includeCancelled));
});

export const POST = withInfosessionActor(async (request, params, actor) => {
  const enrollee = await addEnrollee(actor, z.uuid().parse(params.id), await readJsonBody(request));
  return Response.json(enrollee, { status: statusCodes.CREATED });
});
