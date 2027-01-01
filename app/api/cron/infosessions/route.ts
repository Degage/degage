import { withCron } from '@/api/with-context';
import { runInfosessionScheduledJobs } from '@/actions/infosession/scheduled';

export const runtime = 'nodejs';
export const maxDuration = 300;

export const GET = withCron('infosessions', () => runInfosessionScheduledJobs());
