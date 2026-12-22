import * as z from 'zod';

import { unenrollSelf } from '@/actions/infosession/enrollment';
import { noContentResponse } from '@/api/utils';
import { withInfosessionActor } from '../../with-infosession-actor';

export const POST = withInfosessionActor(async (_request, params, actor) => {
  await unenrollSelf(actor, z.uuid().parse(params.id));
  return noContentResponse();
});
