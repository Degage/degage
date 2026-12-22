import type { Infosession, InfosessionInputParsed } from '@/domain/infosession.model';
import { InfosessionStatus } from '@/domain/infosession.model';
import { getPrismaClient } from '@/storage/utils';
import { dbInfosessionToDomain, infosessionInclude, infosessionInputToDbCreate, infosessionInputToDbUpdate } from './infosession.mappers';

export const dbInfosessionCreate = async (input: InfosessionInputParsed, createdById: string): Promise<Infosession> => {
  const prisma = getPrismaClient();
  const created = await prisma.infosession.create({
    data: infosessionInputToDbCreate(input, createdById),
    include: infosessionInclude,
  });
  return dbInfosessionToDomain(created);
};

export const dbInfosessionUpdate = async (id: string, input: InfosessionInputParsed): Promise<Infosession> => {
  const prisma = getPrismaClient();
  const updated = await prisma.infosession.update({
    where: { id },
    data: infosessionInputToDbUpdate(input),
    include: infosessionInclude,
  });
  return dbInfosessionToDomain(updated);
};

export const dbInfosessionDelete = async (id: string): Promise<void> => {
  const prisma = getPrismaClient();
  await prisma.infosession.delete({ where: { id } });
};

export const dbInfosessionCountAllEnrollments = async (id: string): Promise<number> => {
  const prisma = getPrismaClient();
  return prisma.infosessionEnrollment.count({ where: { infosessionId: id } });
};

export const dbInfosessionCancel = async (id: string, reason: string | null, now: Date): Promise<Infosession> => {
  const prisma = getPrismaClient();
  const updated = await prisma.infosession.update({
    where: { id },
    data: { status: InfosessionStatus.CANCELLED, cancelledAt: now, cancellationReason: reason },
    include: infosessionInclude,
  });
  return dbInfosessionToDomain(updated);
};

export const dbInfosessionComplete = async (id: string, completedById: string, now: Date): Promise<Infosession> => {
  const prisma = getPrismaClient();
  const updated = await prisma.infosession.update({
    where: { id },
    data: { status: InfosessionStatus.COMPLETED, attendanceCompletedAt: now, attendanceCompletedById: completedById },
    include: infosessionInclude,
  });
  return dbInfosessionToDomain(updated);
};

export const dbInfosessionSetReminderSent = async (id: string, sentAt: Date): Promise<void> => {
  const prisma = getPrismaClient();
  await prisma.infosession.update({ where: { id }, data: { reminderSentAt: sentAt } });
};
