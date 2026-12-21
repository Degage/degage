import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/actions/car-onboarding/read', () => ({ readCarOnboarding: vi.fn() }));
vi.mock('@/actions/car-onboarding/save-with-preparation', () => ({ saveCarOnboardingWithPreparationCheck: vi.fn() }));
vi.mock('@/storage/car-onboarding/car-onboarding.info-session', () => ({
  dbCarOnboardingInfoSessionLinksForOwner: vi.fn(),
  dbCarOnboardingSetInfoSessionEnrollment: vi.fn(),
}));
vi.mock('@/storage/infosession/infosession-enrollment.storage', () => ({
  dbUserHasAttendedInfosessionType: vi.fn(),
}));

import { readCarOnboarding } from '@/actions/car-onboarding/read';
import { saveCarOnboardingWithPreparationCheck } from '@/actions/car-onboarding/save-with-preparation';
import { syncCarOnboardingFromAttendanceHistory, syncCarOnboardingsWithEnrollment } from '@/actions/infosession/car-onboarding-sync';
import { CarOnboardingInPreparationStatus, CarOnboardingInfoSessionStatus } from '@/domain/car-onboarding.model';
import { InfosessionEnrollmentStatus } from '@/domain/infosession-enrollment.model';
import { InfosessionType } from '@/domain/infosession.model';
import {
  dbCarOnboardingInfoSessionLinksForOwner,
  dbCarOnboardingSetInfoSessionEnrollment,
} from '@/storage/car-onboarding/car-onboarding.info-session';
import { dbUserHasAttendedInfosessionType } from '@/storage/infosession/infosession-enrollment.storage';
import { carOnboarding } from '../../builders/car-onboarding.builder';

const onboardingId = '550e8400-e29b-41d4-a716-446655440000';
const scheduledAt = new Date('2027-01-12T19:00:00.000Z');
const link = {
  id: onboardingId,
  ownerId: 'u1',
  infoSessionStatus: CarOnboardingInfoSessionStatus.TODO,
  infoSessionEnrollmentId: null,
  infoSessionPcId: null,
  infoSessionDate: null,
};

describe('car onboarding sync', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('ignores sessions that are not for owners', async () => {
    await syncCarOnboardingsWithEnrollment({
      userId: 'u1',
      enrollmentId: 'e1',
      enrollmentStatus: InfosessionEnrollmentStatus.ENROLLED,
      session: { type: InfosessionType.BORROWER, scheduledAt },
    });
    expect(dbCarOnboardingInfoSessionLinksForOwner).not.toHaveBeenCalled();
  });

  it('sets the onboarding enrolled and links the enrollment', async () => {
    vi.mocked(dbCarOnboardingInfoSessionLinksForOwner).mockResolvedValueOnce([link]);
    vi.mocked(dbUserHasAttendedInfosessionType).mockResolvedValueOnce(false);
    vi.mocked(readCarOnboarding).mockResolvedValueOnce(carOnboarding({ id: onboardingId }));

    await syncCarOnboardingsWithEnrollment({
      userId: 'u1',
      enrollmentId: 'e1',
      enrollmentStatus: InfosessionEnrollmentStatus.ENROLLED,
      session: { type: InfosessionType.OWNER, scheduledAt },
    });

    expect(saveCarOnboardingWithPreparationCheck).toHaveBeenCalledWith(
      expect.objectContaining({ infoSessionStatus: CarOnboardingInfoSessionStatus.ENROLLED, infoSessionDate: scheduledAt }),
    );
    expect(dbCarOnboardingSetInfoSessionEnrollment).toHaveBeenCalledWith(onboardingId, 'e1');
  });

  it('leaves a locked onboarding alone and never throws', async () => {
    vi.mocked(dbCarOnboardingInfoSessionLinksForOwner).mockResolvedValueOnce([link]);
    vi.mocked(dbUserHasAttendedInfosessionType).mockResolvedValueOnce(true);
    vi.mocked(readCarOnboarding).mockResolvedValueOnce(
      carOnboarding({ id: onboardingId, statusInPreparation: CarOnboardingInPreparationStatus.LOCKED }),
    );
    await syncCarOnboardingsWithEnrollment({
      userId: 'u1',
      enrollmentId: 'e1',
      enrollmentStatus: InfosessionEnrollmentStatus.PRESENT,
      session: { type: InfosessionType.OWNER, scheduledAt },
    });
    expect(saveCarOnboardingWithPreparationCheck).not.toHaveBeenCalled();

    vi.mocked(dbCarOnboardingInfoSessionLinksForOwner).mockRejectedValueOnce(new Error('db down'));
    await expect(
      syncCarOnboardingsWithEnrollment({
        userId: 'u1',
        enrollmentId: 'e1',
        enrollmentStatus: InfosessionEnrollmentStatus.PRESENT,
        session: { type: InfosessionType.OWNER, scheduledAt },
      }),
    ).resolves.toBeUndefined();
  });

  it('completes a new onboarding for an owner who already attended', async () => {
    vi.mocked(dbUserHasAttendedInfosessionType).mockResolvedValueOnce(true);
    vi.mocked(readCarOnboarding).mockResolvedValueOnce(carOnboarding({ id: onboardingId }));
    await syncCarOnboardingFromAttendanceHistory(onboardingId, 'u1');
    expect(saveCarOnboardingWithPreparationCheck).toHaveBeenCalledWith(
      expect.objectContaining({ infoSessionStatus: CarOnboardingInfoSessionStatus.DONE }),
    );
  });
});
