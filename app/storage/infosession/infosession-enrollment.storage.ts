import {
  type InfosessionEnrollee,
  InfosessionEnrollmentSource,
  InfosessionEnrollmentStatus,
  type MyInfosessionEnrollment,
} from '@/domain/infosession-enrollment.model';
import { InfosessionStatus, InfosessionType, toInfosessionForEnrollee } from '@/domain/infosession.model';
import { Prisma } from '@/storage/client/client';
import { getPrismaClient } from '@/storage/utils';
import { dbInfosessionToDomain, infosessionInclude } from './infosession.mappers';

const NOT_CANCELLED = { not: InfosessionEnrollmentStatus.CANCELLED } as const;

export type DbEnrollmentRow = {
  id: string;
  infosessionId: string;
  userId: string;
  status: InfosessionEnrollmentStatus;
  source: InfosessionEnrollmentSource;
  confirmationSentAt: Date | null;
  reminderSentAt: Date | null;
  followUpSentAt: Date | null;
};

const enrollmentRowSelect = {
  id: true,
  infosessionId: true,
  userId: true,
  status: true,
  source: true,
  confirmationSentAt: true,
  reminderSentAt: true,
  followUpSentAt: true,
} satisfies Prisma.InfosessionEnrollmentSelect;

const toRow = (db: Prisma.InfosessionEnrollmentGetPayload<{ select: typeof enrollmentRowSelect }>): DbEnrollmentRow => ({
  ...db,
  status: db.status as InfosessionEnrollmentStatus,
  source: db.source as InfosessionEnrollmentSource,
});

export const dbEnrollmentRead = async (id: string): Promise<DbEnrollmentRow> => {
  const prisma = getPrismaClient();
  return toRow(await prisma.infosessionEnrollment.findUniqueOrThrow({ where: { id }, select: enrollmentRowSelect }));
};

export const dbEnrollmentFindForUser = async (infosessionId: string, userId: string): Promise<DbEnrollmentRow | null> => {
  const prisma = getPrismaClient();
  const row = await prisma.infosessionEnrollment.findUnique({
    where: { infosessionId_userId: { infosessionId, userId } },
    select: enrollmentRowSelect,
  });
  return row ? toRow(row) : null;
};

export type EnrollParams = {
  infosessionId: string;
  userId: string;
  source: InfosessionEnrollmentSource;
  status: InfosessionEnrollmentStatus;
  enforceCapacity: boolean;
  // Cancels the user's other upcoming enrollment of the same type (one active enrollment per type).
  replaceSameTypeUpcoming: boolean;
  attendanceMarkedById: string | null;
  now: Date;
};

export type EnrollResult =
  | { outcome: 'enrolled'; enrollmentId: string; replacedEnrollmentIds: string[] }
  | { outcome: 'already_enrolled'; enrollmentId: string }
  | { outcome: 'full' }
  | { outcome: 'not_found' };

export const dbEnrollmentEnroll = async (params: EnrollParams): Promise<EnrollResult> => {
  const prisma = getPrismaClient();
  return prisma.$transaction(async (tx) => {
    // Row lock serialises concurrent enrollments for the same session, so the capacity check cannot overbook.
    const locked = await tx.$queryRaw<{ id: string; type: string; maxParticipants: number | null }[]>`
      SELECT "id", "type"::text AS "type", "maxParticipants" FROM "Infosession" WHERE "id" = ${params.infosessionId} FOR UPDATE`;
    const session = locked[0];
    if (!session) return { outcome: 'not_found' };

    const existing = await tx.infosessionEnrollment.findUnique({
      where: { infosessionId_userId: { infosessionId: params.infosessionId, userId: params.userId } },
      select: { id: true, status: true },
    });
    if (existing && existing.status !== InfosessionEnrollmentStatus.CANCELLED) {
      return { outcome: 'already_enrolled', enrollmentId: existing.id };
    }

    if (params.enforceCapacity && session.maxParticipants != null) {
      const active = await tx.infosessionEnrollment.count({ where: { infosessionId: params.infosessionId, status: NOT_CANCELLED } });
      if (active >= session.maxParticipants) return { outcome: 'full' };
    }

    let replacedEnrollmentIds: string[] = [];
    if (params.replaceSameTypeUpcoming) {
      const others = await tx.infosessionEnrollment.findMany({
        where: {
          userId: params.userId,
          status: InfosessionEnrollmentStatus.ENROLLED,
          infosessionId: { not: params.infosessionId },
          infosession: { type: session.type as InfosessionType, scheduledAt: { gte: params.now }, status: InfosessionStatus.SCHEDULED },
        },
        select: { id: true },
      });
      replacedEnrollmentIds = others.map((other) => other.id);
      if (replacedEnrollmentIds.length > 0) {
        await tx.infosessionEnrollment.updateMany({
          where: { id: { in: replacedEnrollmentIds } },
          data: { status: InfosessionEnrollmentStatus.CANCELLED, cancelledAt: params.now },
        });
      }
    }

    const marked = params.status === InfosessionEnrollmentStatus.PRESENT || params.status === InfosessionEnrollmentStatus.ABSENT;
    const data = {
      status: params.status,
      source: params.source,
      enrolledAt: params.now,
      cancelledAt: null,
      attendanceMarkedAt: marked ? params.now : null,
      attendanceMarkedById: marked ? params.attendanceMarkedById : null,
      confirmationSentAt: null,
      reminderSentAt: null,
      followUpSentAt: null,
    };
    const enrollment = existing
      ? await tx.infosessionEnrollment.update({ where: { id: existing.id }, data, select: { id: true } })
      : await tx.infosessionEnrollment.create({
          data: { ...data, infosessionId: params.infosessionId, userId: params.userId },
          select: { id: true },
        });

    return { outcome: 'enrolled', enrollmentId: enrollment.id, replacedEnrollmentIds };
  });
};

export const dbEnrollmentCancel = async (id: string, now: Date): Promise<void> => {
  const prisma = getPrismaClient();
  await prisma.infosessionEnrollment.update({
    where: { id },
    data: { status: InfosessionEnrollmentStatus.CANCELLED, cancelledAt: now, attendanceMarkedAt: null, attendanceMarkedById: null },
  });
};

export const dbEnrollmentCancelAllForSession = async (infosessionId: string, now: Date): Promise<DbEnrollmentRow[]> => {
  const prisma = getPrismaClient();
  const rows = await prisma.infosessionEnrollment.findMany({
    where: { infosessionId, status: InfosessionEnrollmentStatus.ENROLLED },
    select: enrollmentRowSelect,
  });
  await prisma.infosessionEnrollment.updateMany({
    where: { id: { in: rows.map((row) => row.id) } },
    data: { status: InfosessionEnrollmentStatus.CANCELLED, cancelledAt: now },
  });
  return rows.map(toRow);
};

export const dbEnrollmentUpdate = async (
  id: string,
  data: { status?: InfosessionEnrollmentStatus; staffNote?: string | null; attendanceMarkedById?: string | null; now: Date },
): Promise<void> => {
  const prisma = getPrismaClient();
  const marked = data.status === InfosessionEnrollmentStatus.PRESENT || data.status === InfosessionEnrollmentStatus.ABSENT;
  await prisma.infosessionEnrollment.update({
    where: { id },
    data: {
      ...(data.status !== undefined
        ? {
            status: data.status,
            attendanceMarkedAt: marked ? data.now : null,
            attendanceMarkedById: marked ? (data.attendanceMarkedById ?? null) : null,
          }
        : {}),
      ...(data.staffNote !== undefined ? { staffNote: data.staffNote } : {}),
    },
  });
};

export const dbEnrollmentMarkRemainingAbsent = async (infosessionId: string, markedById: string, now: Date): Promise<number> => {
  const prisma = getPrismaClient();
  const result = await prisma.infosessionEnrollment.updateMany({
    where: { infosessionId, status: InfosessionEnrollmentStatus.ENROLLED },
    data: { status: InfosessionEnrollmentStatus.ABSENT, attendanceMarkedAt: now, attendanceMarkedById: markedById },
  });
  return result.count;
};

export const dbEnrollmentCountRemaining = async (infosessionId: string): Promise<number> => {
  const prisma = getPrismaClient();
  return prisma.infosessionEnrollment.count({ where: { infosessionId, status: InfosessionEnrollmentStatus.ENROLLED } });
};

export const dbEnrollmentSetSent = async (
  ids: string[],
  field: 'confirmationSentAt' | 'reminderSentAt' | 'followUpSentAt',
  sentAt: Date,
): Promise<void> => {
  if (ids.length === 0) return;
  const prisma = getPrismaClient();
  await prisma.infosessionEnrollment.updateMany({ where: { id: { in: ids } }, data: { [field]: sentAt } });
};

const hasCarInfo = (onboarding: { brandId: string | null; fuelTypeId: string | null; carTypeId: string | null; carTypeOther: string | null }) =>
  onboarding.brandId != null &&
  onboarding.fuelTypeId != null &&
  (onboarding.carTypeId != null || (onboarding.carTypeOther ?? '').trim() !== '');

const enrolleeSelect = {
  id: true,
  infosessionId: true,
  status: true,
  source: true,
  staffNote: true,
  enrolledAt: true,
  cancelledAt: true,
  attendanceMarkedAt: true,
  followUpSentAt: true,
  user: {
    select: {
      id: true,
      name: true,
      email: true,
      carOnboardings: {
        select: {
          id: true,
          brandId: true,
          fuelTypeId: true,
          carTypeId: true,
          carTypeOther: true,
          simulationId: true,
          town: { select: { zip: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 1,
      },
    },
  },
} satisfies Prisma.InfosessionEnrollmentSelect;

type EnrolleeDb = Prisma.InfosessionEnrollmentGetPayload<{ select: typeof enrolleeSelect }>;

export const dbEnrolleeToDomain = (db: EnrolleeDb): InfosessionEnrollee => {
  const onboarding = db.user.carOnboardings[0] ?? null;
  return {
    id: db.id,
    infosessionId: db.infosessionId,
    user: { id: db.user.id, name: db.user.name, email: db.user.email },
    status: db.status as InfosessionEnrollmentStatus,
    source: db.source as InfosessionEnrollmentSource,
    staffNote: db.staffNote,
    enrolledAt: db.enrolledAt,
    cancelledAt: db.cancelledAt,
    attendanceMarkedAt: db.attendanceMarkedAt,
    followUpSentAt: db.followUpSentAt,
    postalCode: onboarding?.town?.zip ?? null,
    carOnboarding: onboarding ? { id: onboarding.id, hasCarInfo: hasCarInfo(onboarding), simulationId: onboarding.simulationId } : null,
  };
};

export const dbEnrolleesForSession = async (infosessionId: string, includeCancelled: boolean): Promise<InfosessionEnrollee[]> => {
  const prisma = getPrismaClient();
  const rows = await prisma.infosessionEnrollment.findMany({
    where: { infosessionId, status: includeCancelled ? undefined : NOT_CANCELLED },
    select: enrolleeSelect,
    orderBy: [{ enrolledAt: 'asc' }, { id: 'asc' }],
  });
  return rows.map(dbEnrolleeToDomain);
};

export const dbEnrolleeRead = async (id: string): Promise<InfosessionEnrollee> => {
  const prisma = getPrismaClient();
  return dbEnrolleeToDomain(await prisma.infosessionEnrollment.findUniqueOrThrow({ where: { id }, select: enrolleeSelect }));
};

export const dbEnrollmentsForUser = async (userId: string, includeCancelled: boolean): Promise<MyInfosessionEnrollment[]> => {
  const prisma = getPrismaClient();
  const rows = await prisma.infosessionEnrollment.findMany({
    where: { userId, status: includeCancelled ? undefined : NOT_CANCELLED },
    select: { id: true, status: true, enrolledAt: true, infosession: { include: infosessionInclude } },
    orderBy: { infosession: { scheduledAt: 'desc' } },
    take: 100,
  });
  return rows.map((row) => ({
    id: row.id,
    status: row.status as InfosessionEnrollmentStatus,
    enrolledAt: row.enrolledAt,
    infosession: toInfosessionForEnrollee(dbInfosessionToDomain(row.infosession)),
  }));
};

// The user's active booking of this type that has not ended yet (a session can run up to 10 hours).
export const dbEnrollmentFindActiveForUserOfType = async (
  userId: string,
  type: InfosessionType,
  now: Date,
): Promise<{ enrollmentId: string; scheduledAt: Date } | null> => {
  const prisma = getPrismaClient();
  const rows = await prisma.infosessionEnrollment.findMany({
    where: {
      userId,
      status: InfosessionEnrollmentStatus.ENROLLED,
      infosession: { type, status: InfosessionStatus.SCHEDULED, scheduledAt: { gte: new Date(now.getTime() - 600 * 60_000) } },
    },
    select: { id: true, infosession: { select: { scheduledAt: true, durationMinutes: true } } },
    orderBy: { infosession: { scheduledAt: 'asc' } },
  });
  const active = rows.find((row) => row.infosession.scheduledAt.getTime() + row.infosession.durationMinutes * 60_000 > now.getTime());
  return active ? { enrollmentId: active.id, scheduledAt: active.infosession.scheduledAt } : null;
};

export const dbUserHasAttendedInfosessionType = async (userId: string, type: InfosessionType): Promise<boolean> => {
  const prisma = getPrismaClient();
  const count = await prisma.infosessionEnrollment.count({
    where: { userId, status: InfosessionEnrollmentStatus.PRESENT, infosession: { type } },
  });
  return count > 0;
};

export type EnrollmentMailRecipient = {
  enrollmentId: string;
  userId: string;
  email: string;
  name: string;
  locale: string | null;
  status: InfosessionEnrollmentStatus;
};

const recipientSelect = {
  id: true,
  userId: true,
  status: true,
  user: { select: { email: true, name: true, locale: true } },
} satisfies Prisma.InfosessionEnrollmentSelect;

const toRecipient = (row: Prisma.InfosessionEnrollmentGetPayload<{ select: typeof recipientSelect }>): EnrollmentMailRecipient => ({
  enrollmentId: row.id,
  userId: row.userId,
  email: row.user.email,
  name: row.user.name,
  locale: row.user.locale,
  status: row.status as InfosessionEnrollmentStatus,
});

export const dbEnrollmentRecipients = async (where: Prisma.InfosessionEnrollmentWhereInput): Promise<EnrollmentMailRecipient[]> => {
  const prisma = getPrismaClient();
  const rows = await prisma.infosessionEnrollment.findMany({ where, select: recipientSelect, orderBy: { id: 'asc' } });
  return rows.map(toRecipient);
};

export const dbEnrollmentRecipientsByIds = async (ids: string[]): Promise<EnrollmentMailRecipient[]> => {
  if (ids.length === 0) return [];
  return dbEnrollmentRecipients({ id: { in: ids } });
};

export type FollowUpCandidate = EnrollmentMailRecipient & { infosessionId: string; hasCarInfo: boolean; carOnboardingId: string | null };

// Owner sessions that are closed, with present or absent enrollees who have not had their follow-up mail.
export const dbEnrollmentFindDueForFollowUp = async (): Promise<FollowUpCandidate[]> => {
  const prisma = getPrismaClient();
  const rows = await prisma.infosessionEnrollment.findMany({
    where: {
      followUpSentAt: null,
      status: { in: [InfosessionEnrollmentStatus.PRESENT, InfosessionEnrollmentStatus.ABSENT] },
      infosession: { type: InfosessionType.OWNER, status: InfosessionStatus.COMPLETED },
    },
    select: {
      ...recipientSelect,
      infosessionId: true,
      user: {
        select: {
          email: true,
          name: true,
          locale: true,
          carOnboardings: {
            select: { id: true, brandId: true, fuelTypeId: true, carTypeId: true, carTypeOther: true },
            orderBy: { createdAt: 'desc' },
            take: 1,
          },
        },
      },
    },
    take: 500,
  });
  return rows.map((row) => {
    const onboarding = row.user.carOnboardings[0] ?? null;
    return {
      ...toRecipient(row),
      infosessionId: row.infosessionId,
      hasCarInfo: onboarding ? hasCarInfo(onboarding) : false,
      carOnboardingId: onboarding?.id ?? null,
    };
  });
};
