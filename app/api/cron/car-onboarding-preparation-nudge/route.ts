import { withCron } from '@/api/with-context';
import { nudgeDueCarOnboardingPreparations } from '@/actions/car-onboarding/nudge-preparation';

export const runtime = 'nodejs';
export const maxDuration = 60;

export const GET = withCron('car-onboarding-preparation-nudge', () => nudgeDueCarOnboardingPreparations());
