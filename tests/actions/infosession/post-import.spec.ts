import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/actions/infosession/car-onboarding-sync', () => ({ syncCarOnboardingsWithEnrollment: vi.fn() }));
vi.mock('@/actions/infosession/emails', () => ({
  sendMigrationNotice: vi.fn().mockResolvedValue(1),
  sendHostMigrationNotice: vi.fn().mockResolvedValue(true),
}));
vi.mock('@/storage/car-onboarding/car-onboarding.info-session', () => ({ dbCarOnboardingInfoSessionLinksWithPcId: vi.fn() }));
vi.mock('@/storage/infosession/infosession-enrollment.storage', () => ({
  dbEnrollmentFindForUser: vi.fn(),
  dbEnrollmentRead: vi.fn(),
  dbEnrollmentRecipients: vi.fn(),
}));
vi.mock('@/storage/infosession/infosession.read', () => ({
  dbInfosessionFindIdByPcId: vi.fn(),
  dbInfosessionRead: vi.fn(),
}));
vi.mock('@/storage/infosession/infosession-user-lookup', () => ({ dbInfosessionHostsWithUpcomingSessions: vi.fn() }));

import { syncCarOnboardingsWithEnrollment } from '@/actions/infosession/car-onboarding-sync';
import { sendHostMigrationNotice, sendMigrationNotice } from '@/actions/infosession/emails';
import { InfosessionForbiddenError } from '@/actions/infosession/infosession.errors';
import { runInfosessionPostImport } from '@/actions/infosession/post-import';
import { CarOnboardingInfoSessionStatus } from '@/domain/car-onboarding.model';
import { InfosessionEnrollmentStatus } from '@/domain/infosession-enrollment.model';
import { dbCarOnboardingInfoSessionLinksWithPcId } from '@/storage/car-onboarding/car-onboarding.info-session';
import { dbEnrollmentFindForUser, dbEnrollmentRead, dbEnrollmentRecipients } from '@/storage/infosession/infosession-enrollment.storage';
import { dbInfosessionFindIdByPcId, dbInfosessionRead } from '@/storage/infosession/infosession.read';
import { dbInfosessionHostsWithUpcomingSessions } from '@/storage/infosession/infosession-user-lookup';
import { infosession } from '../../builders/infosession.builder';

const admin = { id: 'admin-1', isAdmin: true, isHost: false };
const now = new Date('2027-01-10T12:00:00.000Z');

const arrange = () => {
  vi.mocked(dbCarOnboardingInfoSessionLinksWithPcId).mockResolvedValue([
    {
      id: 'c1',
      ownerId: 'u1',
      infoSessionStatus: CarOnboardingInfoSessionStatus.ENROLLED,
      infoSessionEnrollmentId: null,
      infoSessionPcId: '1359',
      infoSessionDate: null,
    },
    {
      id: 'c2',
      ownerId: 'u2',
      infoSessionStatus: CarOnboardingInfoSessionStatus.ENROLLED,
      infoSessionEnrollmentId: null,
      infoSessionPcId: '9999',
      infoSessionDate: null,
    },
  ]);
  vi.mocked(dbInfosessionFindIdByPcId).mockImplementation(async (pcId) => (pcId === 1359 ? 's1' : null));
  vi.mocked(dbEnrollmentFindForUser).mockResolvedValue({ id: 'e1', status: InfosessionEnrollmentStatus.PRESENT } as never);
  vi.mocked(dbInfosessionRead).mockResolvedValue(infosession({ id: '660e8400-e29b-41d4-a716-446655440000' }));
  vi.mocked(dbEnrollmentRecipients).mockResolvedValue([
    { enrollmentId: 'e2', userId: 'u3', email: 'c@d.e', name: 'C', locale: 'fr', status: InfosessionEnrollmentStatus.ENROLLED },
  ]);
  vi.mocked(dbEnrollmentRead).mockResolvedValue({ id: 'e2', infosessionId: 's1' } as never);
  vi.mocked(dbInfosessionHostsWithUpcomingSessions).mockResolvedValue([
    { userId: 'h1', email: 'h@x.y', name: 'H', locale: 'nl', upcomingCount: 2 },
  ]);
};

describe('runInfosessionPostImport', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('reports without changing or sending anything on a dry run', async () => {
    arrange();
    const report = await runInfosessionPostImport(admin, { dryRun: true, includeHostNotices: true, now });
    expect(report.onboardings).toEqual({ linked: 1, withoutSession: 1, withoutEnrollment: 0 });
    expect(report.enrolleeNotices.due).toBe(1);
    expect(report.hostNotices.due).toBe(1);
    expect(syncCarOnboardingsWithEnrollment).not.toHaveBeenCalled();
    expect(sendMigrationNotice).not.toHaveBeenCalled();
    expect(sendHostMigrationNotice).not.toHaveBeenCalled();
  });

  it('links onboardings and sends the notices for real', async () => {
    arrange();
    const report = await runInfosessionPostImport(admin, { dryRun: false, includeHostNotices: true, now });
    expect(syncCarOnboardingsWithEnrollment).toHaveBeenCalledWith(
      expect.objectContaining({ userId: 'u1', enrollmentId: 'e1', enrollmentStatus: InfosessionEnrollmentStatus.PRESENT }),
    );
    expect(report.enrolleeNotices.sent).toBe(1);
    expect(report.hostNotices.sent).toBe(1);
  });

  it('skips host notices unless asked, and is admin only', async () => {
    arrange();
    const report = await runInfosessionPostImport(admin, { dryRun: false, includeHostNotices: false, now });
    expect(report.hostNotices.due).toBe(0);
    expect(sendHostMigrationNotice).not.toHaveBeenCalled();
    await expect(
      runInfosessionPostImport({ id: 'h', isAdmin: false, isHost: true }, { dryRun: true, includeHostNotices: false }),
    ).rejects.toBeInstanceOf(InfosessionForbiddenError);
  });
});
