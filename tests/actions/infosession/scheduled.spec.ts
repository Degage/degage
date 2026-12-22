import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/actions/infosession/emails', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/actions/infosession/emails')>()),
  sendReminders: vi.fn().mockResolvedValue(1),
  sendOwnerAbsentFollowUp: vi.fn().mockResolvedValue(1),
  sendOwnerPresentNoCarFollowUp: vi.fn().mockResolvedValue(1),
}));
vi.mock('@/storage/infosession/infosession.read', () => ({
  dbInfosessionFindDueForReminder: vi.fn(),
  dbInfosessionRead: vi.fn(),
}));
vi.mock('@/storage/infosession/infosession.write', () => ({ dbInfosessionSetReminderSent: vi.fn() }));
vi.mock('@/storage/infosession/infosession-enrollment.storage', () => ({
  dbEnrolleesForSession: vi.fn(),
  dbEnrollmentFindDueForFollowUp: vi.fn(),
  dbEnrollmentRecipients: vi.fn(),
  dbEnrollmentSetSent: vi.fn(),
}));

import { sendOwnerAbsentFollowUp, sendOwnerPresentNoCarFollowUp, sendReminders } from '@/actions/infosession/emails';
import { sendDueInfosessionFollowUps, sendDueInfosessionReminders } from '@/actions/infosession/scheduled';
import { InfosessionEnrollmentStatus } from '@/domain/infosession-enrollment.model';
import {
  dbEnrolleesForSession,
  dbEnrollmentFindDueForFollowUp,
  dbEnrollmentRecipients,
  dbEnrollmentSetSent,
} from '@/storage/infosession/infosession-enrollment.storage';
import { dbInfosessionFindDueForReminder, dbInfosessionRead } from '@/storage/infosession/infosession.read';
import { dbInfosessionSetReminderSent } from '@/storage/infosession/infosession.write';
import { infosession } from '../../builders/infosession.builder';

const now = new Date('2027-01-11T19:00:00.000Z');
const recipient = { enrollmentId: 'e1', userId: 'u1', email: 'a@b.c', name: 'A', locale: 'nl', status: InfosessionEnrollmentStatus.ENROLLED };

describe('infosession scheduled jobs', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('reminds owners in the next 24 hours and asks for missing car details', async () => {
    const session = infosession();
    vi.mocked(dbInfosessionFindDueForReminder).mockResolvedValueOnce([session]);
    vi.mocked(dbEnrollmentRecipients).mockResolvedValueOnce([recipient]);
    vi.mocked(dbEnrolleesForSession).mockResolvedValueOnce([
      { user: { id: 'u1' }, carOnboarding: { id: '550e8400-e29b-41d4-a716-446655440000', hasCarInfo: false, simulationId: null } } as never,
    ]);

    const result = await sendDueInfosessionReminders(now);

    expect(dbInfosessionFindDueForReminder).toHaveBeenCalledWith(now, new Date('2027-01-12T19:00:00.000Z'));
    const hint = vi.mocked(sendReminders).mock.calls[0][3];
    expect(hint(recipient)).toContain('/app/car-onboardings/550e8400-e29b-41d4-a716-446655440000');
    expect(dbInfosessionSetReminderSent).toHaveBeenCalledWith(session.id, now);
    expect(result).toEqual({ sessions: 1, sent: 1 });
  });

  it('sends the right owner follow-up and stamps people who need none', async () => {
    vi.mocked(dbInfosessionRead).mockResolvedValue(infosession());
    vi.mocked(dbEnrollmentFindDueForFollowUp).mockResolvedValueOnce([
      {
        ...recipient,
        enrollmentId: 'absent',
        status: InfosessionEnrollmentStatus.ABSENT,
        infosessionId: 's1',
        hasCarInfo: false,
        carOnboardingId: null,
      },
      {
        ...recipient,
        enrollmentId: 'no-car',
        status: InfosessionEnrollmentStatus.PRESENT,
        infosessionId: 's1',
        hasCarInfo: false,
        carOnboardingId: 'c1',
      },
      {
        ...recipient,
        enrollmentId: 'done',
        status: InfosessionEnrollmentStatus.PRESENT,
        infosessionId: 's1',
        hasCarInfo: true,
        carOnboardingId: 'c2',
      },
    ]);

    await sendDueInfosessionFollowUps(now);

    expect(sendOwnerAbsentFollowUp).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ enrollmentId: 'absent' }), now);
    expect(sendOwnerPresentNoCarFollowUp).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ enrollmentId: 'no-car' }),
      expect.stringContaining('/app/car-onboardings/c1'),
      now,
    );
    expect(dbEnrollmentSetSent).toHaveBeenCalledWith(['done'], 'followUpSentAt', now);
    expect(dbInfosessionRead).toHaveBeenCalledTimes(1);
  });
});
