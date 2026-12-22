import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/actions/infosession/actor', () => ({ isNativeInfosessionsEnabled: vi.fn().mockResolvedValue(true) }));
vi.mock('@/actions/infosession/enrollment', () => ({ enrollUser: vi.fn(), unenrollUser: vi.fn() }));
vi.mock('@/storage/infosession/infosession.read', () => ({ dbInfosessionRead: vi.fn() }));
vi.mock('@/storage/infosession/infosession-enrollment.storage', () => ({ dbEnrollmentRead: vi.fn() }));
vi.mock('@/storage/car-onboarding/car-onboarding.info-session', () => ({ dbCarOnboardingReadInfoSessionEnrollmentId: vi.fn() }));
vi.mock('@/storage/car-onboarding/car-onboarding.read', () => ({ dbCarOnboardingReadWithRelations: vi.fn() }));
vi.mock('@/actions/car-onboarding/save-with-preparation', () => ({ saveCarOnboardingWithPreparationCheck: vi.fn() }));
vi.mock('@/play-connector/infosession', () => ({ playConnectorEnrollInfosession: vi.fn(), playConnectorUnenrollInfosession: vi.fn() }));

import { enrollCarOnboardingInfoSession } from '@/actions/car-onboarding/enroll-info-session';
import { unenrollCarOnboardingInfoSession } from '@/actions/car-onboarding/unenroll-info-session';
import { enrollUser, unenrollUser } from '@/actions/infosession/enrollment';
import { InfosessionNotEnrollableError } from '@/actions/infosession/infosession.errors';
import { CarOnboardingInfoSessionStatus } from '@/domain/car-onboarding.model';
import { InfosessionEnrollmentSource, InfosessionEnrollmentStatus } from '@/domain/infosession-enrollment.model';
import { InfosessionType } from '@/domain/infosession.model';
import { playConnectorEnrollInfosession } from '@/play-connector/infosession';
import { dbCarOnboardingReadInfoSessionEnrollmentId } from '@/storage/car-onboarding/car-onboarding.info-session';
import { dbCarOnboardingReadWithRelations } from '@/storage/car-onboarding/car-onboarding.read';
import { dbEnrollmentRead } from '@/storage/infosession/infosession-enrollment.storage';
import { dbInfosessionRead } from '@/storage/infosession/infosession.read';
import { carOnboarding } from '../../builders/car-onboarding.builder';
import { infosession } from '../../builders/infosession.builder';

const onboardingId = '550e8400-e29b-41d4-a716-446655440000';
const sessionId = '660e8400-e29b-41d4-a716-446655440000';
const owner = { id: 'owner-1', role: 'user', banned: false };
const nextYear = new Date(Date.now() + 365 * 24 * 3600 * 1000);

describe('car onboarding info session with native infosessions', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('enrolls the owner in an owner session without the Play connector', async () => {
    vi.mocked(dbCarOnboardingReadWithRelations).mockResolvedValueOnce(carOnboarding({ id: onboardingId, owner: { id: 'owner-1' } }));
    vi.mocked(dbInfosessionRead).mockResolvedValueOnce(infosession({ id: sessionId, scheduledAt: nextYear }));

    await enrollCarOnboardingInfoSession(onboardingId, { infosessionId: sessionId }, owner);

    expect(enrollUser).toHaveBeenCalledWith(
      expect.objectContaining({ userId: 'owner-1', source: InfosessionEnrollmentSource.SELF, status: InfosessionEnrollmentStatus.ENROLLED }),
    );
    expect(playConnectorEnrollInfosession).not.toHaveBeenCalled();
  });

  it('refuses a session that is not for owners', async () => {
    vi.mocked(dbCarOnboardingReadWithRelations).mockResolvedValueOnce(carOnboarding({ id: onboardingId, owner: { id: 'owner-1' } }));
    vi.mocked(dbInfosessionRead).mockResolvedValueOnce(infosession({ id: sessionId, scheduledAt: nextYear, type: InfosessionType.BORROWER }));
    await expect(enrollCarOnboardingInfoSession(onboardingId, { infosessionId: sessionId }, owner)).rejects.toBeInstanceOf(
      InfosessionNotEnrollableError,
    );
  });

  it('unenrolls through the linked enrollment', async () => {
    vi.mocked(dbCarOnboardingReadWithRelations).mockResolvedValueOnce(
      carOnboarding({ id: onboardingId, owner: { id: 'owner-1' }, infoSessionStatus: CarOnboardingInfoSessionStatus.ENROLLED }),
    );
    vi.mocked(dbCarOnboardingReadInfoSessionEnrollmentId).mockResolvedValueOnce('e1');
    vi.mocked(dbEnrollmentRead).mockResolvedValueOnce({ id: 'e1', infosessionId: sessionId, userId: 'owner-1', status: 'enrolled' } as never);
    vi.mocked(dbInfosessionRead).mockResolvedValueOnce(infosession({ id: sessionId, scheduledAt: nextYear }));

    await unenrollCarOnboardingInfoSession(onboardingId, owner);

    expect(unenrollUser).toHaveBeenCalledWith(expect.objectContaining({ id: sessionId }), 'e1', 'owner-1', expect.any(Date));
  });
});
