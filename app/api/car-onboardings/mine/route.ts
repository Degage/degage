import { listMyCarOnboardings } from '@/actions/car-onboarding/list-mine';
import { withAuth } from '@/api/with-context';

export const GET = withAuth(async (_request, _context, session) => {
  const records = await listMyCarOnboardings(session.user);
  return Response.json({ records });
});
