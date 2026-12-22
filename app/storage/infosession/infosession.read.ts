import type { Infosession } from '@/domain/infosession.model';
import { InfosessionStatus, LEGACY_ONLY_INFOSESSION_TYPES } from '@/domain/infosession.model';
import { type InfosessionFilter, InfosessionWhen, resolveInfosessionSortOrder } from '@/domain/infosession.filter';
import type { Page } from '@/domain/page.model';
import { Prisma } from '@/storage/client/client';
import { getPrismaClient } from '@/storage/utils';
import { dbInfosessionToDomain, infosessionInclude } from './infosession.mappers';

export const dbInfosessionRead = async (id: string): Promise<Infosession> => {
  const prisma = getPrismaClient();
  const session = await prisma.infosession.findUniqueOrThrow({ where: { id }, include: infosessionInclude });
  return dbInfosessionToDomain(session);
};

export const dbInfosessionFindIdByPcId = async (pcId: number): Promise<string | null> => {
  const prisma = getPrismaClient();
  const row = await prisma.infosession.findUnique({ where: { pcId }, select: { id: true } });
  return row?.id ?? null;
};

export const infosessionFilterToQuery = (filter: InfosessionFilter, now: Date): Prisma.InfosessionWhereInput => {
  const q = filter.query?.trim();
  const and: Prisma.InfosessionWhereInput[] = [];
  if (q) {
    and.push({
      OR: [
        { city: { contains: q, mode: 'insensitive' } },
        { street: { contains: q, mode: 'insensitive' } },
        { comments: { contains: q, mode: 'insensitive' } },
        { typeDescription: { contains: q, mode: 'insensitive' } },
        { host: { is: { name: { contains: q, mode: 'insensitive' } } } },
        { district: { is: { name: { contains: q, mode: 'insensitive' } } } },
      ],
    });
  }
  if (filter.when === InfosessionWhen.UPCOMING) and.push({ scheduledAt: { gte: now } });
  if (filter.when === InfosessionWhen.PAST) and.push({ scheduledAt: { lt: now } });
  if (filter.needsAttendance) and.push({ status: InfosessionStatus.SCHEDULED, scheduledAt: { lt: now } });
  return {
    AND: and,
    type: filter.type ?? undefined,
    status: filter.status ?? undefined,
    districtId: filter.districtId ?? undefined,
    hostId: filter.hostId ?? undefined,
  };
};

export const dbInfosessionSearch = async (filter: InfosessionFilter, now: Date): Promise<Page<Infosession>> => {
  const prisma = getPrismaClient();
  const where = infosessionFilterToQuery(filter, now);
  const [total, sessions] = await Promise.all([
    prisma.infosession.count({ where }),
    prisma.infosession.findMany({
      where,
      include: infosessionInclude,
      skip: filter.skip,
      take: filter.take,
      orderBy: [{ [filter.sortBy]: resolveInfosessionSortOrder(filter) }, { id: 'asc' }],
    }),
  ]);
  return { records: sessions.map(dbInfosessionToDomain), total };
};

// Sessions a member can choose from: scheduled, in the future, not legacy-only.
export const dbInfosessionListOpen = async (now: Date, type: Infosession['type'] | null): Promise<Infosession[]> => {
  const prisma = getPrismaClient();
  const sessions = await prisma.infosession.findMany({
    where: {
      status: InfosessionStatus.SCHEDULED,
      scheduledAt: { gte: now },
      type: type ?? { notIn: [...LEGACY_ONLY_INFOSESSION_TYPES] },
    },
    include: infosessionInclude,
    orderBy: [{ scheduledAt: 'asc' }, { id: 'asc' }],
    take: 200,
  });
  return sessions.map(dbInfosessionToDomain);
};

export const dbInfosessionFindOverlappingOnline = async (
  scheduledAt: Date,
  durationMinutes: number,
  excludeId: string | null,
): Promise<Infosession[]> => {
  const prisma = getPrismaClient();
  const end = new Date(scheduledAt.getTime() + durationMinutes * 60_000);
  // Max session length is 10h, so anything starting more than 10h before `scheduledAt` cannot overlap.
  const earliestStart = new Date(scheduledAt.getTime() - 600 * 60_000);
  const candidates = await prisma.infosession.findMany({
    where: {
      isOnline: true,
      status: { not: InfosessionStatus.CANCELLED },
      scheduledAt: { gte: earliestStart, lt: end },
      id: excludeId ? { not: excludeId } : undefined,
    },
    include: infosessionInclude,
  });
  return candidates
    .map(dbInfosessionToDomain)
    .filter((candidate) => candidate.scheduledAt.getTime() + candidate.durationMinutes * 60_000 > scheduledAt.getTime());
};

export const dbInfosessionFindDueForReminder = async (from: Date, to: Date): Promise<Infosession[]> => {
  const prisma = getPrismaClient();
  const sessions = await prisma.infosession.findMany({
    where: { status: InfosessionStatus.SCHEDULED, reminderSentAt: null, scheduledAt: { gte: from, lte: to } },
    include: infosessionInclude,
  });
  return sessions.map(dbInfosessionToDomain);
};
