import { CarOnboardingInfoSessionStatus } from '@/domain/car-onboarding.model';
import type { UserWithRole } from '@/domain/better-auth-role.model';
import { InfosessionEnrollmentStatus } from '@/domain/infosession-enrollment.model';
import { isUpcoming } from '@/domain/infosession.model';
import {
  assertCarOnboardingNotConfirmedForOwner,
  assertCarOnboardingNotLocked,
  assertCarOnboardingPartialUpdateAllowed,
  assertInfoSessionStatusIsEnrolled,
} from '@/actions/car-onboarding/preparation';
import { readCarOnboarding } from '@/actions/car-onboarding/read';
import { saveCarOnboardingWithPreparationCheck } from '@/actions/car-onboarding/save-with-preparation';
import { CarOnboardingInvalidInfoSessionStatusError } from '@/actions/car-onboarding/car-onboarding-invalid-info-session-status.error';
import { isNativeInfosessionsEnabled } from '@/actions/infosession/actor';
import { unenrollUser } from '@/actions/infosession/enrollment';
import { playConnectorUnenrollInfosession } from '@/play-connector/infosession';
import { dbCarOnboardingReadInfoSessionEnrollmentId } from '@/storage/car-onboarding/car-onboarding.info-session';
import { dbEnrollmentRead } from '@/storage/infosession/infosession-enrollment.storage';
import { dbInfosessionRead } from '@/storage/infosession/infosession.read';

const unenrollNative = async (onboardingId: string): Promise<void> => {
  const enrollmentId = await dbCarOnboardingReadInfoSessionEnrollmentId(onboardingId);
  if (enrollmentId == null) {
    throw new CarOnboardingInvalidInfoSessionStatusError('Info session enrollment data is missing');
  }
  const enrollment = await dbEnrollmentRead(enrollmentId);
  const session = await dbInfosessionRead(enrollment.infosessionId);
  const now = new Date();
  if (enrollment.status !== InfosessionEnrollmentStatus.ENROLLED || !isUpcoming(session, now)) {
    throw new CarOnboardingInvalidInfoSessionStatusError('This info session can no longer be cancelled');
  }
  // Cancelling the enrollment resets the onboarding step to "todo".
  await unenrollUser(session, enrollment.id, enrollment.userId, now);
};

export const unenrollCarOnboardingInfoSession = async (id: string, user: UserWithRole): Promise<void> => {
  const existing = await readCarOnboarding(id);
  await assertCarOnboardingPartialUpdateAllowed(existing, user);
  assertCarOnboardingNotLocked(existing);
  await assertCarOnboardingNotConfirmedForOwner(existing, user);
  assertInfoSessionStatusIsEnrolled(existing);

  if (await isNativeInfosessionsEnabled()) {
    await unenrollNative(id);
    return;
  }

  const ownerId = existing.owner?.id;
  const pcId = existing.infoSessionPcId;
  if (ownerId == null || pcId == null) {
    throw new CarOnboardingInvalidInfoSessionStatusError('Info session enrollment data is missing');
  }

  await playConnectorUnenrollInfosession(ownerId, pcId);

  await saveCarOnboardingWithPreparationCheck({
    ...existing,
    infoSessionDate: null,
    infoSessionPcId: null,
    infoSessionStatus: CarOnboardingInfoSessionStatus.TODO,
  });
};
