import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/actions/infosession/actor', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/actions/infosession/actor')>()),
  assertNativeInfosessionsAvailable: vi.fn(),
}));
vi.mock('@/actions/infosession/emails', () => ({
  sendEnrollmentConfirmations: vi.fn(),
}));
vi.mock('@/actions/infosession/car-onboarding-sync', () => ({
  syncCarOnboardingsWithEnrollment: vi.fn(),
}));
vi.mock('@/storage/infosession/infosession.read', () => ({
  dbInfosessionRead: vi.fn(),
  dbInfosessionListOpen: vi.fn(),
}));
vi.mock('@/storage/infosession/infosession.write', () => ({
  dbInfosessionComplete: vi.fn(),
}));
vi.mock('@/storage/infosession/infosession-user-lookup', () => ({
  dbInfosessionUserLookup: vi.fn(),
}));
vi.mock('@/storage/infosession/infosession-enrollment.storage', () => ({
  dbEnrolleeRead: vi.fn(),
  dbEnrolleesForSession: vi.fn(),
  dbEnrollmentCancel: vi.fn(),
  dbEnrollmentCountRemaining: vi.fn(),
  dbEnrollmentEnroll: vi.fn(),
  dbEnrollmentFindForUser: vi.fn(),
  dbEnrollmentMarkRemainingAbsent: vi.fn(),
  dbEnrollmentRead: vi.fn(),
  dbEnrollmentRecipients: vi.fn().mockResolvedValue([]),
  dbEnrollmentRecipientsByIds: vi.fn().mockResolvedValue([]),
  dbEnrollmentSetSent: vi.fn(),
  dbEnrollmentUpdate: vi.fn(),
  dbEnrollmentsForUser: vi.fn(),
}));

import { syncCarOnboardingsWithEnrollment } from '@/actions/infosession/car-onboarding-sync';
import { sendEnrollmentConfirmations } from '@/actions/infosession/emails';
import {
  addEnrollee,
  completeInfosession,
  enrollSelf,
  listOpenInfosessionsForMember,
  lookupUsersForEnrollment,
  unenrollSelf,
  updateEnrollee,
} from '@/actions/infosession/enrollment';
import {
  InfosessionAttendanceIncompleteError,
  InfosessionForbiddenError,
  InfosessionFullError,
  InfosessionInvalidStateError,
  InfosessionNotEnrollableError,
  InfosessionNotEnrolledError,
} from '@/actions/infosession/infosession.errors';
import { InfosessionEnrollmentSource, InfosessionEnrollmentStatus } from '@/domain/infosession-enrollment.model';
import { InfosessionStatus } from '@/domain/infosession.model';
import {
  dbEnrollmentCountRemaining,
  dbEnrollmentEnroll,
  dbEnrollmentFindForUser,
  dbEnrollmentMarkRemainingAbsent,
  dbEnrollmentRead,
  dbEnrollmentRecipients,
  dbEnrollmentSetSent,
  dbEnrollmentUpdate,
  dbEnrollmentsForUser,
} from '@/storage/infosession/infosession-enrollment.storage';
import { dbInfosessionListOpen, dbInfosessionRead } from '@/storage/infosession/infosession.read';
import { dbInfosessionComplete } from '@/storage/infosession/infosession.write';
import { dbInfosessionUserLookup } from '@/storage/infosession/infosession-user-lookup';
import { infosession } from '../../builders/infosession.builder';

const now = new Date('2027-01-10T12:00:00.000Z');
const future = new Date('2027-01-12T19:00:00.000Z');
const past = new Date('2027-01-05T19:00:00.000Z');
const sessionId = '660e8400-e29b-41d4-a716-446655440000';
const enrollmentId = '770e8400-e29b-41d4-a716-446655440000';
const member = { id: 'member-1', isAdmin: false, isHost: false };
const host = { id: 'host-1', isAdmin: false, isHost: true };
const admin = { id: 'admin-1', isAdmin: true, isHost: false };

describe('infosession enrollment', () => {
  afterEach(() => {
    vi.clearAllMocks();
    vi.mocked(dbInfosessionRead).mockReset();
  });

  it('enrolls a member, syncs their onboarding and sends the confirmation', async () => {
    const session = infosession({ scheduledAt: future });
    vi.mocked(dbInfosessionRead).mockResolvedValue(session);
    vi.mocked(dbEnrollmentEnroll).mockResolvedValueOnce({ outcome: 'enrolled', enrollmentId, replacedEnrollmentIds: [] });

    await enrollSelf(member, sessionId, now);

    expect(dbEnrollmentEnroll).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'member-1',
        source: InfosessionEnrollmentSource.SELF,
        enforceCapacity: true,
        replaceSameTypeUpcoming: true,
      }),
    );
    expect(syncCarOnboardingsWithEnrollment).toHaveBeenCalledWith(
      expect.objectContaining({ enrollmentId, enrollmentStatus: InfosessionEnrollmentStatus.ENROLLED }),
    );
    expect(sendEnrollmentConfirmations).toHaveBeenCalled();
  });

  it('releases the enrollment it replaced', async () => {
    vi.mocked(dbInfosessionRead).mockResolvedValue(infosession({ scheduledAt: future }));
    vi.mocked(dbEnrollmentEnroll).mockResolvedValueOnce({ outcome: 'enrolled', enrollmentId, replacedEnrollmentIds: ['old-1'] });
    vi.mocked(dbEnrollmentRead).mockResolvedValueOnce({ id: 'old-1', infosessionId: 'old-session', userId: 'member-1' } as never);

    await enrollSelf(member, sessionId, now);

    expect(syncCarOnboardingsWithEnrollment).toHaveBeenCalledWith(
      expect.objectContaining({ enrollmentId: 'old-1', enrollmentStatus: InfosessionEnrollmentStatus.CANCELLED }),
    );
  });

  it('reports a full session', async () => {
    vi.mocked(dbInfosessionRead).mockResolvedValue(infosession({ scheduledAt: future, maxParticipants: 2, enrolledCount: 2 }));
    await expect(enrollSelf(member, sessionId, now)).rejects.toBeInstanceOf(InfosessionFullError);

    vi.mocked(dbInfosessionRead).mockResolvedValue(infosession({ scheduledAt: future }));
    vi.mocked(dbEnrollmentEnroll).mockResolvedValueOnce({ outcome: 'full' });
    await expect(enrollSelf(member, sessionId, now)).rejects.toBeInstanceOf(InfosessionFullError);
  });

  it('refuses past and cancelled sessions', async () => {
    vi.mocked(dbInfosessionRead).mockResolvedValue(infosession({ scheduledAt: past }));
    await expect(enrollSelf(member, sessionId, now)).rejects.toBeInstanceOf(InfosessionNotEnrollableError);
    vi.mocked(dbInfosessionRead).mockResolvedValue(infosession({ scheduledAt: future, status: InfosessionStatus.CANCELLED }));
    await expect(enrollSelf(member, sessionId, now)).rejects.toBeInstanceOf(InfosessionNotEnrollableError);
    expect(dbEnrollmentEnroll).not.toHaveBeenCalled();
  });

  it('only unenrolls an active enrollment before the start', async () => {
    vi.mocked(dbInfosessionRead).mockResolvedValue(infosession({ scheduledAt: future }));
    vi.mocked(dbEnrollmentFindForUser).mockResolvedValueOnce(null);
    await expect(unenrollSelf(member, sessionId, now)).rejects.toBeInstanceOf(InfosessionNotEnrolledError);

    vi.mocked(dbInfosessionRead).mockResolvedValue(infosession({ scheduledAt: past }));
    vi.mocked(dbEnrollmentFindForUser).mockResolvedValueOnce({ id: enrollmentId, status: InfosessionEnrollmentStatus.ENROLLED } as never);
    await expect(unenrollSelf(member, sessionId, now)).rejects.toBeInstanceOf(InfosessionInvalidStateError);
  });

  it('marks each open session with my status', async () => {
    vi.mocked(dbInfosessionListOpen).mockResolvedValueOnce([
      infosession({ id: sessionId }),
      infosession({ id: '660e8400-e29b-41d4-a716-446655440001' }),
    ]);
    vi.mocked(dbEnrollmentsForUser).mockResolvedValueOnce([
      { id: enrollmentId, status: InfosessionEnrollmentStatus.ENROLLED, enrolledAt: now, infosession: { id: sessionId } } as never,
    ]);
    const list = await listOpenInfosessionsForMember(member, null, now);
    expect(list.map((item) => item.myEnrollmentStatus)).toEqual([InfosessionEnrollmentStatus.ENROLLED, null]);
  });

  it('lets a host add a person, and admins record history without a follow-up', async () => {
    vi.mocked(dbInfosessionRead).mockResolvedValue(infosession({ scheduledAt: past, status: InfosessionStatus.COMPLETED }));
    await expect(addEnrollee(host, sessionId, { userId: 'u2', status: 'present' }, now)).rejects.toBeInstanceOf(InfosessionForbiddenError);

    vi.mocked(dbEnrollmentEnroll).mockResolvedValueOnce({ outcome: 'enrolled', enrollmentId, replacedEnrollmentIds: [] });
    await addEnrollee(admin, sessionId, { userId: 'u2', status: 'present' }, now);
    expect(dbEnrollmentEnroll).toHaveBeenCalledWith(expect.objectContaining({ source: InfosessionEnrollmentSource.ADMIN, status: 'present' }));
    expect(dbEnrollmentSetSent).toHaveBeenCalledWith([enrollmentId], 'followUpSentAt', now);
    expect(sendEnrollmentConfirmations).not.toHaveBeenCalled();
  });

  it('refuses attendance before the session starts', async () => {
    vi.mocked(dbInfosessionRead).mockResolvedValue(infosession({ scheduledAt: future }));
    await expect(addEnrollee(host, sessionId, { userId: 'u2', status: 'present' }, now)).rejects.toBeInstanceOf(InfosessionInvalidStateError);
    vi.mocked(dbEnrollmentRead).mockResolvedValueOnce({
      id: enrollmentId,
      infosessionId: sessionId,
      userId: 'u2',
      status: 'enrolled',
    } as never);
    await expect(updateEnrollee(host, sessionId, enrollmentId, { status: 'present' }, now)).rejects.toBeInstanceOf(
      InfosessionInvalidStateError,
    );
  });

  it('marks attendance and syncs the onboarding', async () => {
    vi.mocked(dbInfosessionRead).mockResolvedValue(infosession({ scheduledAt: past }));
    vi.mocked(dbEnrollmentRead).mockResolvedValueOnce({
      id: enrollmentId,
      infosessionId: sessionId,
      userId: 'u2',
      status: 'enrolled',
    } as never);
    await updateEnrollee(host, sessionId, enrollmentId, { status: 'present' }, now);
    expect(dbEnrollmentUpdate).toHaveBeenCalledWith(
      enrollmentId,
      expect.objectContaining({ status: 'present', attendanceMarkedById: 'host-1' }),
    );
    expect(syncCarOnboardingsWithEnrollment).toHaveBeenCalledWith(expect.objectContaining({ userId: 'u2', enrollmentStatus: 'present' }));
  });

  it('closes attendance only when everyone is marked, or marks the rest absent', async () => {
    vi.mocked(dbInfosessionRead).mockResolvedValue(infosession({ scheduledAt: past }));
    vi.mocked(dbEnrollmentCountRemaining).mockResolvedValueOnce(2);
    await expect(completeInfosession(host, sessionId, {}, now)).rejects.toBeInstanceOf(InfosessionAttendanceIncompleteError);

    vi.mocked(dbEnrollmentRecipients).mockResolvedValueOnce([
      { enrollmentId: 'e9', userId: 'u9', email: 'x@y.z', name: 'X', locale: null, status: InfosessionEnrollmentStatus.ENROLLED },
    ]);
    await completeInfosession(host, sessionId, { markRemainingAbsent: true }, now);
    expect(dbEnrollmentMarkRemainingAbsent).toHaveBeenCalledWith(sessionId, 'host-1', now);
    expect(syncCarOnboardingsWithEnrollment).toHaveBeenCalledWith(expect.objectContaining({ enrollmentId: 'e9', enrollmentStatus: 'absent' }));
    expect(dbInfosessionComplete).toHaveBeenCalledWith(sessionId, 'host-1', now);
  });

  it('cannot close a session that has not started', async () => {
    vi.mocked(dbInfosessionRead).mockResolvedValue(infosession({ scheduledAt: future }));
    await expect(completeInfosession(host, sessionId, {}, now)).rejects.toBeInstanceOf(InfosessionInvalidStateError);
  });

  it('keeps the member lookup narrow for hosts and closed for members', async () => {
    vi.mocked(dbInfosessionUserLookup).mockResolvedValue([]);
    await lookupUsersForEnrollment(host, 'jan');
    expect(dbInfosessionUserLookup).toHaveBeenLastCalledWith('jan', false);
    await lookupUsersForEnrollment(admin, 'jan');
    expect(dbInfosessionUserLookup).toHaveBeenLastCalledWith('jan', true);
    await expect(lookupUsersForEnrollment(member, 'jan')).rejects.toBeInstanceOf(InfosessionForbiddenError);
  });
});
