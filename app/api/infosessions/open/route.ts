import * as z from 'zod';

import { listOpenInfosessionsForMember } from '@/actions/infosession/enrollment';
import { InfosessionType } from '@/domain/infosession.model';
import { badRequestResponseFromZod } from '@/api/utils';
import { withInfosessionActor } from '../with-infosession-actor';

const querySchema = z.object({ type: z.enum(InfosessionType).nullable().default(null) });

export const GET = withInfosessionActor(async (request, _params, actor) => {
  const query = querySchema.safeParse({ type: request.nextUrl.searchParams.get('type') });
  if (!query.success) return badRequestResponseFromZod(query);
  return Response.json(await listOpenInfosessionsForMember(actor, query.data.type));
});
