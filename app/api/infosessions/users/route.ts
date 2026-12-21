import { lookupUsersForEnrollment } from '@/actions/infosession/enrollment';
import { withInfosessionActor } from '../with-infosession-actor';

export const GET = withInfosessionActor(async (request, _params, actor) => {
  const query = request.nextUrl.searchParams.get('query') ?? '';
  return Response.json(await lookupUsersForEnrollment(actor, query));
});
