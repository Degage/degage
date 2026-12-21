import { listMyInfosessionEnrollments } from '@/actions/infosession/enrollment';
import { withInfosessionActor } from '../with-infosession-actor';

export const GET = withInfosessionActor(async (_request, _params, actor) => {
  return Response.json(await listMyInfosessionEnrollments(actor));
});
