import {
  CarOnboardingInfoSessionStatus,
  carOnboardingInfoSessionEnrollInputSchema,
  isPlayConnectorSectionComplete,
} from '@/domain/car-onboarding.model';
import type { UserWithRole } from '@/domain/better-auth-role.model';
import { InfosessionEnrollmentSource, InfosessionEnrollmentStatus } from '@/domain/infosession-enrollment.model';
import { InfosessionType, isEnrollable } from '@/domain/infosession.model';
import { carOnboardingNativeInfoSessionEnrollInputSchema } from '@/domain/infosession-onboarding.input';
import {
  assertCarOnboardingNotConfirmedForOwner,
  assertCarOnboardingNotLocked,
  assertCarOnboardingPartialUpdateAllowed,
  assertInfoSessionStatusIsTodo,
} from '@/actions/car-onboarding/preparation';
import { readCarOnboarding } from '@/actions/car-onboarding/read';
import { saveCarOnboardingWithPreparationCheck } from '@/actions/car-onboarding/save-with-preparation';
import { CarOnboardingInvalidInfoSessionStatusError } from '@/actions/car-onboarding/car-onboarding-invalid-info-session-status.error';
import { isNativeInfosessionsEnabled } from '@/actions/infosession/actor';
import { enrollUser } from '@/actions/infosession/enrollment';
import { InfosessionNotEnrollableError } from '@/actions/infosession/infosession.errors';
import { playConnectorEnrollInfosession } from '@/play-connector/infosession';
import { dbInfosessionRead } from '@/storage/infosession/infosession.read';

const enrollNative = async (ownerId: string, body: unknown, caller: UserWithRole): Promise<void> => {
  const { infosessionId } = carOnboardingNativeInfoSessionEnrollInputSchema.parse(body);
  const now = new Date();
  const session = await dbInfosessionRead(infosessionId);
  if (session.type !== InfosessionType.OWNER || !isEnrollable(session, now)) throw new InfosessionNotEnrollableError();
  // The enrollment syncs the onboarding step to "enrolled" and links it.
  await enrollUser({
    session,
    userId: ownerId,
    source: caller.id === ownerId ? InfosessionEnrollmentSource.SELF : InfosessionEnrollmentSource.ADMIN,
    status: InfosessionEnrollmentStatus.ENROLLED,
    enforceCapacity: true,
    markedById: null,
    now,
  });
};

export const enrollCarOnboardingInfoSession = async (id: string, body: unknown, user: UserWithRole): Promise<void> => {
  const existing = await readCarOnboarding(id);
  await assertCarOnboardingPartialUpdateAllowed(existing, user);
  assertCarOnboardingNotLocked(existing);
  await assertCarOnboardingNotConfirmedForOwner(existing, user);
  assertInfoSessionStatusIsTodo(existing);

  const ownerId = existing.owner?.id;
  if (ownerId == null) {
    throw new CarOnboardingInvalidInfoSessionStatusError('Car onboarding has no owner');
  }

  if (await isNativeInfosessionsEnabled()) {
    await enrollNative(ownerId, body, user);
    return;
  }

  if (!isPlayConnectorSectionComplete(existing)) {
    throw new CarOnboardingInvalidInfoSessionStatusError('Play connector must be configured before enrolling in an info session');
  }

  const parsed = carOnboardingInfoSessionEnrollInputSchema.parse(body);

  await playConnectorEnrollInfosession(ownerId, parsed.infoSessionPcId);

  await saveCarOnboardingWithPreparationCheck({
    ...existing,
    infoSessionDate: parsed.infoSessionDate,
    infoSessionPcId: parsed.infoSessionPcId,
    infoSessionStatus: CarOnboardingInfoSessionStatus.ENROLLED,
  });
};
