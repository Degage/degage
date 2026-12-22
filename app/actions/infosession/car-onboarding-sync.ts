import { readCarOnboarding } from '@/actions/car-onboarding/read';
import { saveCarOnboardingWithPreparationCheck } from '@/actions/car-onboarding/save-with-preparation';
import { CarOnboardingInPreparationStatus, CarOnboardingInfoSessionStatus } from '@/domain/car-onboarding.model';
import { InfosessionEnrollmentStatus } from '@/domain/infosession-enrollment.model';
import { InfosessionType } from '@/domain/infosession.model';
import { decideOnboardingInfoSession } from '@/domain/infosession-onboarding';
import { logger } from '@/lib/logger';
import {
  type CarOnboardingInfoSessionLink,
  dbCarOnboardingInfoSessionLinksForOwner,
  dbCarOnboardingSetInfoSessionEnrollment,
} from '@/storage/car-onboarding/car-onboarding.info-session';
import { dbEnrollmentFindActiveForUserOfType, dbUserHasAttendedInfosessionType } from '@/storage/infosession/infosession-enrollment.storage';

export type EnrollmentSyncInput = {
  userId: string;
  enrollmentId: string;
  enrollmentStatus: InfosessionEnrollmentStatus;
  session: { type: InfosessionType; scheduledAt: Date };
};

const applyToOnboarding = async (link: CarOnboardingInfoSessionLink, input: EnrollmentSyncInput, hasAttended: boolean): Promise<void> => {
  const change = decideOnboardingInfoSession(link, {
    enrollmentId: input.enrollmentId,
    enrollmentStatus: input.enrollmentStatus,
    scheduledAt: input.session.scheduledAt,
    hasAttendedOwnerSession: hasAttended,
  });
  if (!change) return;

  const onboarding = await readCarOnboarding(link.id);
  if (onboarding.statusInPreparation === CarOnboardingInPreparationStatus.LOCKED) return;

  await saveCarOnboardingWithPreparationCheck({
    ...onboarding,
    infoSessionStatus: change.infoSessionStatus,
    infoSessionDate: change.infoSessionDate ?? (change.infoSessionStatus === onboarding.infoSessionStatus ? onboarding.infoSessionDate : null),
  });
  if (change.infoSessionEnrollmentId !== link.infoSessionEnrollmentId) {
    await dbCarOnboardingSetInfoSessionEnrollment(link.id, change.infoSessionEnrollmentId);
  }
};

// Keeps the owner's car onboarding info-session step in line with their owner-session enrollment. Never throws:
// a failed sync must not undo the enrollment or attendance change that triggered it.
export const syncCarOnboardingsWithEnrollment = async (input: EnrollmentSyncInput): Promise<void> => {
  if (input.session.type !== InfosessionType.OWNER) return;
  try {
    const links = await dbCarOnboardingInfoSessionLinksForOwner(input.userId);
    if (links.length === 0) return;
    const hasAttended = await dbUserHasAttendedInfosessionType(input.userId, InfosessionType.OWNER);
    for (const link of links) {
      await applyToOnboarding(link, input, hasAttended);
    }
  } catch (error) {
    logger.exception(error, { phase: 'syncCarOnboardingsWithEnrollment', enrollmentId: input.enrollmentId });
  }
};

// For a new onboarding: an owner who already attended an owner session has the step done straight away, and an owner
// who already booked one gets that booking linked instead of being asked to book again.
export const syncNewCarOnboardingWithInfosessions = async (onboardingId: string, ownerId: string, now: Date = new Date()): Promise<void> => {
  try {
    if (await dbUserHasAttendedInfosessionType(ownerId, InfosessionType.OWNER)) {
      const onboarding = await readCarOnboarding(onboardingId);
      if (
        onboarding.infoSessionStatus === CarOnboardingInfoSessionStatus.DONE ||
        onboarding.statusInPreparation === CarOnboardingInPreparationStatus.LOCKED
      )
        return;
      await saveCarOnboardingWithPreparationCheck({ ...onboarding, infoSessionStatus: CarOnboardingInfoSessionStatus.DONE });
      return;
    }

    const booking = await dbEnrollmentFindActiveForUserOfType(ownerId, InfosessionType.OWNER, now);
    if (!booking) return;
    const link = (await dbCarOnboardingInfoSessionLinksForOwner(ownerId)).find((candidate) => candidate.id === onboardingId);
    if (!link) return;
    await applyToOnboarding(
      link,
      {
        userId: ownerId,
        enrollmentId: booking.enrollmentId,
        enrollmentStatus: InfosessionEnrollmentStatus.ENROLLED,
        session: { type: InfosessionType.OWNER, scheduledAt: booking.scheduledAt },
      },
      false,
    );
  } catch (error) {
    logger.exception(error, { phase: 'syncNewCarOnboardingWithInfosessions', onboardingId });
  }
};
