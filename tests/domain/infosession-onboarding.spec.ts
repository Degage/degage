import { describe, expect, it } from 'vitest';

import { CarOnboardingInfoSessionStatus } from '@/domain/car-onboarding.model';
import { InfosessionEnrollmentStatus } from '@/domain/infosession-enrollment.model';
import { decideOnboardingInfoSession } from '@/domain/infosession-onboarding';

const scheduledAt = new Date('2027-01-12T19:00:00.000Z');
const context = (enrollmentStatus: InfosessionEnrollmentStatus, hasAttendedOwnerSession = false) => ({
  enrollmentId: 'enrollment-1',
  enrollmentStatus,
  scheduledAt,
  hasAttendedOwnerSession,
});

describe('decideOnboardingInfoSession', () => {
  it('marks a todo onboarding enrolled and links it', () => {
    expect(
      decideOnboardingInfoSession(
        { infoSessionStatus: CarOnboardingInfoSessionStatus.TODO, infoSessionEnrollmentId: null },
        context(InfosessionEnrollmentStatus.ENROLLED),
      ),
    ).toEqual({
      infoSessionStatus: CarOnboardingInfoSessionStatus.ENROLLED,
      infoSessionDate: scheduledAt,
      infoSessionEnrollmentId: 'enrollment-1',
    });
  });

  it('completes the step when the owner was present', () => {
    expect(
      decideOnboardingInfoSession(
        { infoSessionStatus: CarOnboardingInfoSessionStatus.ENROLLED, infoSessionEnrollmentId: 'enrollment-1' },
        context(InfosessionEnrollmentStatus.PRESENT, true),
      ),
    ).toEqual({
      infoSessionStatus: CarOnboardingInfoSessionStatus.DONE,
      infoSessionDate: scheduledAt,
      infoSessionEnrollmentId: 'enrollment-1',
    });
  });

  it('resets the step when this enrollment is cancelled or absent', () => {
    for (const status of [InfosessionEnrollmentStatus.CANCELLED, InfosessionEnrollmentStatus.ABSENT]) {
      expect(
        decideOnboardingInfoSession(
          { infoSessionStatus: CarOnboardingInfoSessionStatus.ENROLLED, infoSessionEnrollmentId: 'enrollment-1' },
          context(status),
        ),
      ).toEqual({ infoSessionStatus: CarOnboardingInfoSessionStatus.TODO, infoSessionDate: null, infoSessionEnrollmentId: null });
    }
  });

  it('leaves an onboarding linked to another enrollment alone when this one is cancelled', () => {
    expect(
      decideOnboardingInfoSession(
        { infoSessionStatus: CarOnboardingInfoSessionStatus.ENROLLED, infoSessionEnrollmentId: 'other' },
        context(InfosessionEnrollmentStatus.CANCELLED),
      ),
    ).toBeNull();
  });

  it('keeps a manual done set by an admin', () => {
    expect(
      decideOnboardingInfoSession(
        { infoSessionStatus: CarOnboardingInfoSessionStatus.DONE, infoSessionEnrollmentId: null },
        context(InfosessionEnrollmentStatus.ENROLLED),
      ),
    ).toBeNull();
  });

  it('keeps done when the owner attended another owner session before', () => {
    expect(
      decideOnboardingInfoSession(
        { infoSessionStatus: CarOnboardingInfoSessionStatus.DONE, infoSessionEnrollmentId: 'earlier' },
        context(InfosessionEnrollmentStatus.ABSENT, true),
      ),
    ).toBeNull();
  });

  it('reverts a done that came from this enrollment when attendance is withdrawn', () => {
    expect(
      decideOnboardingInfoSession(
        { infoSessionStatus: CarOnboardingInfoSessionStatus.DONE, infoSessionEnrollmentId: 'enrollment-1' },
        context(InfosessionEnrollmentStatus.ABSENT, false),
      ),
    ).toEqual({ infoSessionStatus: CarOnboardingInfoSessionStatus.TODO, infoSessionDate: null, infoSessionEnrollmentId: null });
  });

  it('follows a moved session while staying enrolled', () => {
    expect(
      decideOnboardingInfoSession(
        {
          infoSessionStatus: CarOnboardingInfoSessionStatus.ENROLLED,
          infoSessionEnrollmentId: 'enrollment-1',
          infoSessionDate: new Date('2027-01-05T19:00:00.000Z'),
        },
        context(InfosessionEnrollmentStatus.ENROLLED),
      ),
    ).toEqual({
      infoSessionStatus: CarOnboardingInfoSessionStatus.ENROLLED,
      infoSessionDate: scheduledAt,
      infoSessionEnrollmentId: 'enrollment-1',
    });
    expect(
      decideOnboardingInfoSession(
        { infoSessionStatus: CarOnboardingInfoSessionStatus.ENROLLED, infoSessionEnrollmentId: 'enrollment-1', infoSessionDate: scheduledAt },
        context(InfosessionEnrollmentStatus.ENROLLED),
      ),
    ).toBeNull();
  });
});
