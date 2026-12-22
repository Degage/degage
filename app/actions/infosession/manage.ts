import {
  type InfosessionActor,
  assertCanManageInfosession,
  assertNativeInfosessionsAvailable,
  assertStaff,
  canManageInfosession,
} from '@/actions/infosession/actor';
import { syncCarOnboardingsWithEnrollment } from '@/actions/infosession/car-onboarding-sync';
import { sendSessionCancelled, sendSessionChanged } from '@/actions/infosession/emails';
import {
  InfosessionCapacityError,
  InfosessionForbiddenError,
  InfosessionHasEnrollmentsError,
  InfosessionInvalidStateError,
  InfosessionOnlineOverlapError,
  InfosessionTypeLockedError,
  InfosessionTypeNotAllowedError,
} from '@/actions/infosession/infosession.errors';
import { type InfosessionFilter } from '@/domain/infosession.filter';
import { InfosessionEnrollmentStatus } from '@/domain/infosession-enrollment.model';
import {
  type Infosession,
  type InfosessionForEnrollee,
  type InfosessionInputParsed,
  type InfosessionListItem,
  InfosessionStatus,
  canEditInfosession,
  creatableInfosessionTypes,
  hasMaterialChange,
  infosessionCancelInputSchema,
  infosessionInputSchema,
  toInfosessionForEnrollee,
  toInfosessionListItem,
} from '@/domain/infosession.model';
import type { Page } from '@/domain/page.model';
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

const assertTypeAllowed = (actor: InfosessionActor, input: InfosessionInputParsed, existing: Infosession | null): void => {
  if (existing && existing.type === input.type) return;
  if (!creatableInfosessionTypes(actor.isAdmin).includes(input.type)) throw new InfosessionTypeNotAllowedError();
};

const assertNoOnlineOverlap = async (input: InfosessionInputParsed, excludeId: string | null): Promise<void> => {
  if (!input.isOnline) return;
  const overlapping = await dbInfosessionFindOverlappingOnline(input.scheduledAt, input.durationMinutes, excludeId);
  if (overlapping.length > 0) throw new InfosessionOnlineOverlapError();
};

// Hosts always host their own sessions; only admins pick another host.
const resolveHostId = (actor: InfosessionActor, input: InfosessionInputParsed, existing: Infosession | null): string | null => {
  if (actor.isAdmin) return input.hostId ?? existing?.host?.id ?? actor.id;
  return existing?.host?.id ?? actor.id;
};

export const createInfosession = async (actor: InfosessionActor, body: unknown): Promise<Infosession> => {
  assertStaff(actor);
  await assertNativeInfosessionsAvailable(actor);
  const input = infosessionInputSchema.parse(body);
  assertTypeAllowed(actor, input, null);
  await assertNoOnlineOverlap(input, null);
  return dbInfosessionCreate({ ...input, hostId: resolveHostId(actor, input, null) }, actor.id);
};

export const updateInfosession = async (actor: InfosessionActor, id: string, body: unknown, now: Date = new Date()): Promise<Infosession> => {
  const existing = await dbInfosessionRead(id);
  assertCanManageInfosession(actor, existing);
  if (!canEditInfosession(existing, now, actor.isAdmin)) throw new InfosessionInvalidStateError();

  const input = infosessionInputSchema.parse(body);
  // Bookings (and the car onboardings linked to them) belong to the type people booked: an owner booking must stay an owner session.
  if (input.type !== existing.type && existing.enrolledCount > 0) throw new InfosessionTypeLockedError();
  assertTypeAllowed(actor, input, existing);
  if (input.maxParticipants != null && input.maxParticipants < existing.enrolledCount) throw new InfosessionCapacityError();
  await assertNoOnlineOverlap(input, id);

  const updated = await dbInfosessionUpdate(id, { ...input, hostId: resolveHostId(actor, input, existing) });

  if (updated.status === InfosessionStatus.SCHEDULED && hasMaterialChange(existing, updated)) {
    const recipients = await dbEnrollmentRecipients({ infosessionId: id, status: InfosessionEnrollmentStatus.ENROLLED });
    await sendSessionChanged(updated, recipients, now);
    if (existing.scheduledAt.getTime() !== updated.scheduledAt.getTime()) {
      for (const recipient of recipients) {
        await syncCarOnboardingsWithEnrollment({
          userId: recipient.userId,
          enrollmentId: recipient.enrollmentId,
          enrollmentStatus: recipient.status,
          session: updated,
        });
      }
    }
  }
  return updated;
};

export const deleteInfosession = async (actor: InfosessionActor, id: string): Promise<void> => {
  const existing = await dbInfosessionRead(id);
  assertCanManageInfosession(actor, existing);
  if ((await dbInfosessionCountAllEnrollments(id)) > 0) throw new InfosessionHasEnrollmentsError();
  await dbInfosessionDelete(id);
};

export const cancelInfosession = async (actor: InfosessionActor, id: string, body: unknown, now: Date = new Date()): Promise<Infosession> => {
  const existing = await dbInfosessionRead(id);
  assertCanManageInfosession(actor, existing);
  if (existing.status !== InfosessionStatus.SCHEDULED) throw new InfosessionInvalidStateError();
  const { reason } = infosessionCancelInputSchema.parse(body ?? {});

  const cancelled = await dbInfosessionCancel(id, reason, now);
  const released = await dbEnrollmentCancelAllForSession(id, now);
  const recipients = await dbEnrollmentRecipients({ id: { in: released.map((row) => row.id) } });
  await sendSessionCancelled({ ...cancelled, cancellationReason: reason }, recipients, now);
  for (const row of released) {
    await syncCarOnboardingsWithEnrollment({
      userId: row.userId,
      enrollmentId: row.id,
      enrollmentStatus: InfosessionEnrollmentStatus.CANCELLED,
      session: cancelled,
    });
  }
  return dbInfosessionRead(id);
};

export type InfosessionStaffView = Infosession & { canManage: boolean };

export type InfosessionMemberView = (InfosessionListItem | InfosessionForEnrollee) & {
  myEnrollmentStatus: InfosessionEnrollmentStatus | null;
  canManage: false;
};

// Staff who can manage the session get every field; anyone else gets the member shape, with the address only once enrolled.
export const readInfosessionForActor = async (actor: InfosessionActor, id: string): Promise<InfosessionStaffView | InfosessionMemberView> => {
  const session = await dbInfosessionRead(id);
  if (canManageInfosession(actor, session)) return { ...session, canManage: true };

  await assertNativeInfosessionsAvailable(actor);
  const enrollment = await dbEnrollmentFindForUser(id, actor.id);
  const myEnrollmentStatus = enrollment?.status ?? null;
  const isEnrolled = myEnrollmentStatus != null && myEnrollmentStatus !== InfosessionEnrollmentStatus.CANCELLED;
  if (!isEnrolled && session.status === InfosessionStatus.CANCELLED) throw new InfosessionForbiddenError();
  const shape = isEnrolled ? toInfosessionForEnrollee(session) : toInfosessionListItem(session);
  return { ...shape, myEnrollmentStatus, canManage: false };
};

export const searchInfosessionsForActor = async (
  actor: InfosessionActor,
  filter: InfosessionFilter,
  now: Date = new Date(),
): Promise<Page<Infosession>> => {
  assertStaff(actor);
  await assertNativeInfosessionsAvailable(actor);
  // Hosts only ever see their own sessions.
  const scoped = actor.isAdmin ? filter : { ...filter, hostId: actor.id };
  return dbInfosessionSearch(scoped, now);
};

export const readInfosessionRaw = async (id: string): Promise<Infosession> => dbInfosessionRead(id);
