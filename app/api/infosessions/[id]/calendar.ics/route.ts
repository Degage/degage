import * as z from 'zod';

import { buildInfosessionCalendar } from '@/actions/infosession/calendar';
import { getRequestLocale } from '@/context/request-context';
import { withInfosessionActor } from '../../with-infosession-actor';

export const GET = withInfosessionActor(async (_request, params, actor) => {
  const ics = await buildInfosessionCalendar(actor, z.uuid().parse(params.id), getRequestLocale());
  return new Response(ics, {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': 'attachment; filename="infosession.ics"',
    },
  });
});
