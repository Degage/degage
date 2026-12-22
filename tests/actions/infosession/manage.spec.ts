import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/actions/infosession/actor', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/actions/infosession/actor')>()),
  assertNativeInfosessionsAvailable: vi.fn(),
}));
vi.mock('@/actions/infosession/emails', () => ({
  sendSessionChanged: vi.fn(),
  sendSessionCancelled: vi.fn(),
}));
vi.mock('@/actions/infosession/car-onboarding-sync', () => ({
  syncCarOnboardingsWithEnrollment: vi.fn(),
}));
vi.mock('@/storage/infosession/infosession.read', () => ({
  dbInfosessionRead: vi.fn(),
  dbInfosessionSearch: vi.fn(),
  dbInfosessionFindOverlappingOnline: vi.fn().mockResolvedValue([]),
}));
vi.mock('@/storage/infosession/infosession.write', () => ({
  dbInfosessionCreate: vi.fn(),
  dbInfosessionUpdate: vi.fn(),
  dbInfosessionDelete: vi.fn(),
  dbInfosessionCancel: vi.fn(),
  dbInfosessionCountAllEnrollments: vi.fn(),
}));
vi.mock('@/storage/infosession/infosession-enrollment.storage', () => ({
  dbEnrollmentRecipients: vi.fn().mockResolvedValue([]),
  dbEnrollmentCancelAllForSession: vi.fn().mockResolvedValue([]),
  dbEnrollmentFindForUser: vi.fn(),
}));

import { syncCarOnboardingsWithEnrollment } from '@/actions/infosession/car-onboarding-sync';
import { sendSessionCancelled, sendSessionChanged } from '@/actions/infosession/emails';
import {
  InfosessionCapacityError,
  InfosessionForbiddenError,
  InfosessionHasEnrollmentsError,
  InfosessionOnlineOverlapError,
  InfosessionTypeLockedError,
  InfosessionTypeNotAllowedError,
} from '@/actions/infosession/infosession.errors';
import {
  cancelInfosession,
  createInfosession,
  deleteInfosession,
  readInfosessionForActor,
  searchInfosessionsForActor,
  updateInfosession,
} from '@/actions/infosession/manage';
import { InfosessionEnrollmentStatus } from '@/domain/infosession-enrollment.model';
import { infosessionFilterSchema } from '@/domain/infosession.filter';
import { InfosessionStatus, InfosessionType } from '@/domain/infosession.model';
import {
  dbEnrollmentCancelAllForSession,
  dbEnrollmentFindForUser,
  dbEnrollmentRecipients,
} from '@/storage/infosession/infosession-enrollment.storage';
import { dbInfosessionFindOverlappingOnline, dbInfosessionRead, dbInfosessionSearch } from '@/storage/infosession/infosession.read';
import {
  dbInfosessionCancel,
  dbInfosessionCountAllEnrollments,
  dbInfosessionCreate,
  dbInfosessionDelete,
  dbInfosessionUpdate,
} from '@/storage/infosession/infosession.write';
import { infosession } from '../../builders/infosession.builder';

const host = { id: 'host-1', isAdmin: false, isHost: true };
const otherHost = { id: 'host-2', isAdmin: false, isHost: true };
const admin = { id: 'admin-1', isAdmin: true, isHost: false };
const member = { id: 'member-1', isAdmin: false, isHost: false };
const now = new Date('2027-01-10T12:00:00.000Z');
const id = '660e8400-e29b-41d4-a716-446655440000';

const input = {
  type: InfosessionType.OWNER,
  scheduledAt: '2027-01-12T19:00:00.000Z',
  street: 'Sint-Widostraat',
  houseNumber: '11',
  postalCode: '9000',
  city: 'Gent',
};

describe('infosession management', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('creates a session hosted by the host, whatever host they send', async () => {
    vi.mocked(dbInfosessionCreate).mockResolvedValueOnce(infosession());
    await createInfosession(host, { ...input, hostId: 'someone-else' });
    expect(dbInfosessionCreate).toHaveBeenCalledWith(expect.objectContaining({ hostId: 'host-1' }), 'host-1');
  });

  it('lets an admin pick the host', async () => {
    vi.mocked(dbInfosessionCreate).mockResolvedValueOnce(infosession());
    await createInfosession(admin, { ...input, hostId: 'host-2' });
    expect(dbInfosessionCreate).toHaveBeenCalledWith(expect.objectContaining({ hostId: 'host-2' }), 'admin-1');
  });

  it('refuses members and type other for hosts', async () => {
    await expect(createInfosession(member, input)).rejects.toBeInstanceOf(InfosessionForbiddenError);
    await expect(createInfosession(host, { ...input, type: InfosessionType.OTHER, typeDescription: 'x' })).rejects.toBeInstanceOf(
      InfosessionTypeNotAllowedError,
    );
    expect(dbInfosessionCreate).not.toHaveBeenCalled();
  });

  it('refuses an online session that overlaps another one', async () => {
    vi.mocked(dbInfosessionFindOverlappingOnline).mockResolvedValueOnce([infosession({ isOnline: true })]);
    await expect(
      createInfosession(host, { type: InfosessionType.BORROWER, scheduledAt: input.scheduledAt, isOnline: true }),
    ).rejects.toBeInstanceOf(InfosessionOnlineOverlapError);
  });

  it('does not let a host change someone else’s session', async () => {
    vi.mocked(dbInfosessionRead).mockResolvedValueOnce(infosession({ host: { id: 'host-1' } }));
    await expect(updateInfosession(otherHost, id, input, now)).rejects.toBeInstanceOf(InfosessionForbiddenError);
  });

  it('keeps the type once people have booked', async () => {
    vi.mocked(dbInfosessionRead).mockResolvedValueOnce(infosession({ type: InfosessionType.OWNER, enrolledCount: 3 }));
    await expect(updateInfosession(host, id, { ...input, type: InfosessionType.BORROWER }, now)).rejects.toBeInstanceOf(
      InfosessionTypeLockedError,
    );
    expect(dbInfosessionUpdate).not.toHaveBeenCalled();
  });

  it('changes the type while nobody has booked', async () => {
    vi.mocked(dbInfosessionRead).mockResolvedValueOnce(infosession({ type: InfosessionType.OWNER, enrolledCount: 0 }));
    vi.mocked(dbInfosessionUpdate).mockResolvedValueOnce(infosession({ type: InfosessionType.BORROWER }));
    await updateInfosession(host, id, { ...input, type: InfosessionType.BORROWER }, now);
    expect(dbInfosessionUpdate).toHaveBeenCalledWith(id, expect.objectContaining({ type: InfosessionType.BORROWER }));
  });

  it('refuses a maximum below the number of enrolled people', async () => {
    vi.mocked(dbInfosessionRead).mockResolvedValueOnce(infosession({ enrolledCount: 5 }));
    await expect(updateInfosession(host, id, { ...input, maxParticipants: 3 }, now)).rejects.toBeInstanceOf(InfosessionCapacityError);
  });

  it('emails enrollees and resyncs onboardings when the time changes', async () => {
    const before = infosession();
    const after = infosession({ scheduledAt: new Date('2027-01-13T19:00:00.000Z') });
    vi.mocked(dbInfosessionRead).mockResolvedValueOnce(before);
    vi.mocked(dbInfosessionUpdate).mockResolvedValueOnce(after);
    const recipient = {
      enrollmentId: 'e1',
      userId: 'u1',
      email: 'a@b.c',
      name: 'A',
      locale: 'nl',
      status: InfosessionEnrollmentStatus.ENROLLED,
    };
    vi.mocked(dbEnrollmentRecipients).mockResolvedValueOnce([recipient]);

    await updateInfosession(host, id, { ...input, scheduledAt: after.scheduledAt.toISOString() }, now);

    expect(sendSessionChanged).toHaveBeenCalledWith(after, [recipient], now);
    expect(syncCarOnboardingsWithEnrollment).toHaveBeenCalledWith(expect.objectContaining({ enrollmentId: 'e1', session: after }));
  });

  it('does not email when only the comments change', async () => {
    const before = infosession();
    vi.mocked(dbInfosessionRead).mockResolvedValueOnce(before);
    vi.mocked(dbInfosessionUpdate).mockResolvedValueOnce({ ...before, comments: 'Bel aan' });
    await updateInfosession(host, id, { ...input, comments: 'Bel aan' }, now);
    expect(sendSessionChanged).not.toHaveBeenCalled();
  });

  it('only deletes a session nobody ever enrolled for', async () => {
    vi.mocked(dbInfosessionRead).mockResolvedValue(infosession());
    vi.mocked(dbInfosessionCountAllEnrollments).mockResolvedValueOnce(2);
    await expect(deleteInfosession(host, id)).rejects.toBeInstanceOf(InfosessionHasEnrollmentsError);
    vi.mocked(dbInfosessionCountAllEnrollments).mockResolvedValueOnce(0);
    await deleteInfosession(host, id);
    expect(dbInfosessionDelete).toHaveBeenCalledWith(id);
    vi.mocked(dbInfosessionRead).mockReset();
  });

  it('cancels, releases enrollments, emails and resets onboardings', async () => {
    const session = infosession();
    vi.mocked(dbInfosessionRead)
      .mockResolvedValueOnce(session)
      .mockResolvedValueOnce({ ...session, status: InfosessionStatus.CANCELLED });
    vi.mocked(dbInfosessionCancel).mockResolvedValueOnce({ ...session, status: InfosessionStatus.CANCELLED });
    const released = { id: 'e1', infosessionId: id, userId: 'u1', status: InfosessionEnrollmentStatus.ENROLLED } as never;
    vi.mocked(dbEnrollmentCancelAllForSession).mockResolvedValueOnce([released]);

    await cancelInfosession(host, id, { reason: 'Ziek' }, now);

    expect(dbInfosessionCancel).toHaveBeenCalledWith(id, 'Ziek', now);
    expect(sendSessionCancelled).toHaveBeenCalled();
    expect(syncCarOnboardingsWithEnrollment).toHaveBeenCalledWith(
      expect.objectContaining({ enrollmentId: 'e1', enrollmentStatus: InfosessionEnrollmentStatus.CANCELLED }),
    );
  });

  it('scopes a host search to their own sessions', async () => {
    vi.mocked(dbInfosessionSearch).mockResolvedValue({ records: [], total: 0 });
    const filter = infosessionFilterSchema.parse({ hostId: 'host-2' });
    await searchInfosessionsForActor(host, filter, now);
    expect(dbInfosessionSearch).toHaveBeenLastCalledWith(expect.objectContaining({ hostId: 'host-1' }), now);
    await searchInfosessionsForActor(admin, filter, now);
    expect(dbInfosessionSearch).toHaveBeenLastCalledWith(expect.objectContaining({ hostId: 'host-2' }), now);
  });

  it('shows members the address only once they are enrolled', async () => {
    vi.mocked(dbInfosessionRead).mockResolvedValue(infosession({ host: { id: 'host-1' } }));
    vi.mocked(dbEnrollmentFindForUser).mockResolvedValueOnce(null);
    const anonymous = await readInfosessionForActor(member, id);
    expect(anonymous).not.toHaveProperty('street');
    expect(anonymous.canManage).toBe(false);

    vi.mocked(dbEnrollmentFindForUser).mockResolvedValueOnce({ id: 'e1', status: InfosessionEnrollmentStatus.ENROLLED } as never);
    const enrolled = await readInfosessionForActor(member, id);
    expect(enrolled).toHaveProperty('street', 'Sint-Widostraat');

    const asHost = await readInfosessionForActor(host, id);
    expect(asHost.canManage).toBe(true);
    vi.mocked(dbInfosessionRead).mockReset();
  });
});
