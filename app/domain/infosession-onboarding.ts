import { CarOnboardingInfoSessionStatus } from '@/domain/car-onboarding.model';
import { InfosessionEnrollmentStatus } from '@/domain/infosession-enrollment.model';

export type OnboardingInfoSessionState = {
  infoSessionStatus: CarOnboardingInfoSessionStatus;
  infoSessionEnrollmentId: string | null;
  infoSessionDate?: Date | null;
};

export type OnboardingInfoSessionChange = {
  infoSessionStatus: CarOnboardingInfoSessionStatus;
  infoSessionDate: Date | null;
  infoSessionEnrollmentId: string | null;
};

export type OnboardingSyncContext = {
  enrollmentId: string;
  enrollmentStatus: InfosessionEnrollmentStatus;
  scheduledAt: Date;
  // The owner was present at any owner session, this one included.
  hasAttendedOwnerSession: boolean;
};

// Decides how one owner car onboarding follows an owner-session enrollment. Returns null when nothing changes.
export const decideOnboardingInfoSession = (
  onboarding: OnboardingInfoSessionState,
  context: OnboardingSyncContext,
): OnboardingInfoSessionChange | null => {
  const linkedHere = onboarding.infoSessionEnrollmentId === context.enrollmentId;
  const current = onboarding.infoSessionStatus;

  let next: OnboardingInfoSessionChange | null;
  if (context.hasAttendedOwnerSession) {
    next = {
      infoSessionStatus: CarOnboardingInfoSessionStatus.DONE,
      infoSessionDate: context.enrollmentStatus === InfosessionEnrollmentStatus.PRESENT || linkedHere ? context.scheduledAt : null,
      infoSessionEnrollmentId:
        context.enrollmentStatus === InfosessionEnrollmentStatus.PRESENT ? context.enrollmentId : onboarding.infoSessionEnrollmentId,
    };
    if (current === CarOnboardingInfoSessionStatus.DONE && !linkedHere && context.enrollmentStatus !== InfosessionEnrollmentStatus.PRESENT) {
      return null;
    }
  } else if (context.enrollmentStatus === InfosessionEnrollmentStatus.ENROLLED) {
    // A manual "done" set by an admin stays, unless it came from this enrollment.
    if (current === CarOnboardingInfoSessionStatus.DONE && !linkedHere) return null;
    next = {
      infoSessionStatus: CarOnboardingInfoSessionStatus.ENROLLED,
      infoSessionDate: context.scheduledAt,
      infoSessionEnrollmentId: context.enrollmentId,
    };
  } else {
    // Cancelled or absent: release only what this enrollment set.
    if (!linkedHere) return null;
    next = { infoSessionStatus: CarOnboardingInfoSessionStatus.TODO, infoSessionDate: null, infoSessionEnrollmentId: null };
  }

  // A moved session keeps the same status and link, but the date shown in the onboarding must follow.
  const sameDate =
    next.infoSessionDate == null ||
    (onboarding.infoSessionDate != null && onboarding.infoSessionDate.getTime() === next.infoSessionDate.getTime());
  const unchanged = next.infoSessionStatus === current && next.infoSessionEnrollmentId === onboarding.infoSessionEnrollmentId && sameDate;
  return unchanged ? null : next;
};
