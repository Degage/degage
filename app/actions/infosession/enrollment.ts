import { type InfosessionActor, assertCanManageInfosession, assertNativeInfosessionsAvailable } from '@/actions/infosession/actor';
import { syncCarOnboardingsWithEnrollment } from '@/actions/infosession/car-onboarding-sync';
import { sendEnrollmentConfirmations } from '@/actions/infosession/emails';
import {
  InfosessionAlreadyEnrolledError,
  InfosessionAttendanceIncompleteError,
  InfosessionForbiddenError,
  InfosessionFullError,
  InfosessionInvalidStateError,
  InfosessionNotEnrollableError,
  InfosessionNotEnrolledError,
} from '@/actions/infosession/infosession.errors';
import { NotFoundError } from '@/actions/app.error';
import {
  type InfosessionEnrollee,
  InfosessionEnrollmentSource,
  InfosessionEnrollmentStatus,
  type MyInfosessionEnrollment,
  infosessionAddEnrolleeSchema,
  infosessionEnrollmentUpdateSchema,
} from '@/domain/infosession-enrollment.model';
import {
  type Infosession,
  type InfosessionListItem,
  InfosessionStatus,
  InfosessionType,
  isAttendanceOpen,
  isEnrollable,
  isUpcoming,
  toInfosessionListItem,
} from '@/domain/infosession.model';
import {
  dbEnrolleeRead,
  dbEnrolleesForSession,
  dbEnrollmentCancel,
  dbEnrollmentCountRemaining,
  dbEnrollmentEnroll,
  dbEnrollmentFindForUser,
  dbEnrollmentMarkRemainingAbsent,
  dbEnrollmentRead,
  dbEnrollmentRecipients,
  dbEnrollmentRecipientsByIds,
  dbEnrollmentSetSent,
  dbEnrollmentUpdate,
  dbEnrollmentsForUser,
} from '@/storage/infosession/infosession-enrollment.storage';
import { dbInfosessionListOpen, dbInfosessionRead } from '@/storage/infosession/infosession.read';
import { dbInfosessionComplete } from '@/storage/infosession/infosession.write';
import { type InfosessionUserOption, dbInfosessionUserLookup } from '@/storage/infosession/infosession-user-lookup';

export type EnrollUserParams = {
  session: Infosession;
  userId: string;
  source: InfosessionEnrollmentSource;
  status: InfosessionEnrollmentStatus;
  enforceCapacity: boolean;
  markedById: string | null;
  now: Date;
};

// Shared by self-enrollment, staff "add user" and the car onboarding step.
export const enrollUser = async (params: EnrollUserParams): Promise<string> => {
  const result = await dbEnrollmentEnroll({
    infosessionId: params.session.id!,
    userId: params.userId,
    source: params.source,
    status: params.status,
    enforceCapacity: params.enforceCapacity,
    replaceSameTypeUpcoming: params.status === InfosessionEnrollmentStatus.ENROLLED && isUpcoming(params.session, params.now),
    attendanceMarkedById: params.markedById,
    now: params.now,
  });
  if (result.outcome === 'not_found') throw new NotFoundError();
  if (result.outcome === 'full') throw new InfosessionFullError();
  if (result.outcome === 'already_enrolled') throw new InfosessionAlreadyEnrolledError();

  const session = await dbInfosessionRead(params.session.id!);
  for (const replacedId of result.replacedEnrollmentIds) {
    const replaced = await dbEnrollmentRead(replacedId);
    const replacedSession = await dbInfosessionRead(replaced.infosessionId);
    await syncCarOnboardingsWithEnrollment({
      userId: params.userId,
      enrollmentId: replacedId,
      enrollmentStatus: InfosessionEnrollmentStatus.CANCELLED,
      session: replacedSession,
    });
  }
  await syncCarOnboardingsWithEnrollment({
    userId: params.userId,
    enrollmentId: result.enrollmentId,
    enrollmentStatus: params.status,
    session,
  });
  if (params.status === InfosessionEnrollmentStatus.ENROLLED && isUpcoming(session, params.now)) {
    await sendEnrollmentConfirmations(session, await dbEnrollmentRecipientsByIds([result.enrollmentId]), params.now);
  }
  return result.enrollmentId;
};

export const unenrollUser = async (session: Infosession, enrollmentId: string, userId: string, now: Date): Promise<void> => {
  await dbEnrollmentCancel(enrollmentId, now);
  await syncCarOnboardingsWithEnrollment({ userId, enrollmentId, enrollmentStatus: InfosessionEnrollmentStatus.CANCELLED, session });
};

export type MemberInfosessionListItem = InfosessionListItem & { myEnrollmentStatus: InfosessionEnrollmentStatus | null };

export const listOpenInfosessionsForMember = async (
  actor: InfosessionActor,
  type: InfosessionType | null,
  now: Date = new Date(),
): Promise<MemberInfosessionListItem[]> => {
  await assertNativeInfosessionsAvailable(actor);
  const sessions = await dbInfosessionListOpen(now, type);
  const mine = await dbEnrollmentsForUser(actor.id, false);
  const statusBySession = new Map(mine.map((enrollment) => [enrollment.infosession.id, enrollment.status]));
  return sessions.map((session) => ({ ...toInfosessionListItem(session), myEnrollmentStatus: statusBySession.get(session.id!) ?? null }));
};

export const listMyInfosessionEnrollments = async (actor: InfosessionActor): Promise<MyInfosessionEnrollment[]> => {
  await assertNativeInfosessionsAvailable(actor);
  return dbEnrollmentsForUser(actor.id, false);
};

export const enrollSelf = async (actor: InfosessionActor, sessionId: string, now: Date = new Date()): Promise<string> => {
  await assertNativeInfosessionsAvailable(actor);
  const session = await dbInfosessionRead(sessionId);
  if (!isEnrollable(session, now)) {
    if (session.status === InfosessionStatus.SCHEDULED && isUpcoming(session, now) && session.type !== InfosessionType.BICYCLE) {
      throw new InfosessionFullError();
    }
    throw new InfosessionNotEnrollableError();
  }
  return enrollUser({
    session,
    userId: actor.id,
    source: InfosessionEnrollmentSource.SELF,
    status: InfosessionEnrollmentStatus.ENROLLED,
    enforceCapacity: true,
    markedById: null,
    now,
  });
};

export const unenrollSelf = async (actor: InfosessionActor, sessionId: string, now: Date = new Date()): Promise<void> => {
  await assertNativeInfosessionsAvailable(actor);
  const session = await dbInfosessionRead(sessionId);
  const enrollment = await dbEnrollmentFindForUser(sessionId, actor.id);
  if (!enrollment || enrollment.status !== InfosessionEnrollmentStatus.ENROLLED) throw new InfosessionNotEnrolledError();
  if (!isUpcoming(session, now)) throw new InfosessionInvalidStateError('The infosession has already started');
  await unenrollUser(session, enrollment.id, actor.id, now);
};

const readManagedSession = async (actor: InfosessionActor, sessionId: string): Promise<Infosession> => {
  const session = await dbInfosessionRead(sessionId);
  assertCanManageInfosession(actor, session);
  return session;
};

export const listEnrollees = async (actor: InfosessionActor, sessionId: string, includeCancelled = false): Promise<InfosessionEnrollee[]> => {
  await readManagedSession(actor, sessionId);
  return dbEnrolleesForSession(sessionId, includeCancelled);
};

export const addEnrollee = async (
  actor: InfosessionActor,
  sessionId: string,
  body: unknown,
  now: Date = new Date(),
): Promise<InfosessionEnrollee> => {
  const session = await readManagedSession(actor, sessionId);
  const input = infosessionAddEnrolleeSchema.parse(body);
  if (session.status === InfosessionStatus.CANCELLED) throw new InfosessionInvalidStateError();
  // Only admins add people to closed sessions, e.g. to record history.
  if (!actor.isAdmin && session.status !== InfosessionStatus.SCHEDULED) throw new InfosessionForbiddenError();
  if (isUpcoming(session, now) && input.status !== InfosessionEnrollmentStatus.ENROLLED) {
    throw new InfosessionInvalidStateError('Attendance can only be recorded once the session has started');
  }
  const enrollmentId = await enrollUser({
    session,
    userId: input.userId,
    source: actor.isAdmin && session.host?.id !== actor.id ? InfosessionEnrollmentSource.ADMIN : InfosessionEnrollmentSource.HOST,
    status: input.status,
    enforceCapacity: !input.overrideCapacity,
    markedById: actor.id,
    now,
  });
  // History added to a closed session must not trigger a follow-up mail.
  if (session.status === InfosessionStatus.COMPLETED) await dbEnrollmentSetSent([enrollmentId], 'followUpSentAt', now);
  return dbEnrolleeRead(enrollmentId);
};

const readEnrollmentInSession = async (sessionId: string, enrollmentId: string) => {
  const enrollment = await dbEnrollmentRead(enrollmentId);
  if (enrollment.infosessionId !== sessionId) throw new NotFoundError();
  return enrollment;
};

export const updateEnrollee = async (
  actor: InfosessionActor,
  sessionId: string,
  enrollmentId: string,
  body: unknown,
  now: Date = new Date(),
): Promise<InfosessionEnrollee> => {
  const session = await readManagedSession(actor, sessionId);
  const enrollment = await readEnrollmentInSession(sessionId, enrollmentId);
  const input = infosessionEnrollmentUpdateSchema.parse(body);

  if (input.status !== undefined && input.status !== enrollment.status) {
    if (enrollment.status === InfosessionEnrollmentStatus.CANCELLED) throw new InfosessionInvalidStateError();
    const markingAttendance = input.status !== InfosessionEnrollmentStatus.ENROLLED;
    if (markingAttendance && !isAttendanceOpen(session, now, actor.isAdmin)) {
      throw new InfosessionInvalidStateError('Attendance opens when the session starts');
    }
    if (session.status === InfosessionStatus.COMPLETED && !actor.isAdmin) throw new InfosessionInvalidStateError();
  }

  await dbEnrollmentUpdate(enrollmentId, { status: input.status, staffNote: input.staffNote, attendanceMarkedById: actor.id, now });

  if (input.status !== undefined && input.status !== enrollment.status) {
    await syncCarOnboardingsWithEnrollment({ userId: enrollment.userId, enrollmentId, enrollmentStatus: input.status, session });
  }
  return dbEnrolleeRead(enrollmentId);
};

export const removeEnrollee = async (
  actor: InfosessionActor,
  sessionId: string,
  enrollmentId: string,
  now: Date = new Date(),
): Promise<void> => {
  const session = await readManagedSession(actor, sessionId);
  const enrollment = await readEnrollmentInSession(sessionId, enrollmentId);
  if (enrollment.status === InfosessionEnrollmentStatus.CANCELLED) return;
  if (session.status === InfosessionStatus.COMPLETED && !actor.isAdmin) throw new InfosessionInvalidStateError();
  await unenrollUser(session, enrollmentId, enrollment.userId, now);
};

export const completeInfosession = async (
  actor: InfosessionActor,
  sessionId: string,
  body: unknown,
  now: Date = new Date(),
): Promise<Infosession> => {
  const session = await readManagedSession(actor, sessionId);
  if (session.status !== InfosessionStatus.SCHEDULED || isUpcoming(session, now)) throw new InfosessionInvalidStateError();
  const markRemainingAbsent = (body as { markRemainingAbsent?: unknown } | null)?.markRemainingAbsent === true;

  if (markRemainingAbsent) {
    const remaining = await dbEnrollmentRecipients({ infosessionId: sessionId, status: InfosessionEnrollmentStatus.ENROLLED });
    await dbEnrollmentMarkRemainingAbsent(sessionId, actor.id, now);
    for (const recipient of remaining) {
      await syncCarOnboardingsWithEnrollment({
        userId: recipient.userId,
        enrollmentId: recipient.enrollmentId,
        enrollmentStatus: InfosessionEnrollmentStatus.ABSENT,
        session,
      });
    }
  } else if ((await dbEnrollmentCountRemaining(sessionId)) > 0) {
    throw new InfosessionAttendanceIncompleteError();
  }
  return dbInfosessionComplete(sessionId, actor.id, now);
};

export const lookupUsersForEnrollment = async (actor: InfosessionActor, query: string): Promise<InfosessionUserOption[]> => {
  if (!actor.isAdmin && !actor.isHost) throw new InfosessionForbiddenError();
  return dbInfosessionUserLookup(query, actor.isAdmin);
};

// Admins see a member's whole history (followed, absent, cancelled) on the user page.
export const listInfosessionHistoryForUser = async (actor: InfosessionActor, userId: string): Promise<MyInfosessionEnrollment[]> => {
  if (!actor.isAdmin) throw new InfosessionForbiddenError();
  return dbEnrollmentsForUser(userId, true);
};
