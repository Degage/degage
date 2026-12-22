import { User } from '@/domain/user.model';
import { getPrismaClient } from '@/storage/utils';
import { dbUserToDomain, userWithRolesInclude } from './user.mappers';

export async function dbUserGetLocale(userId: string): Promise<string | null> {
  const prisma = getPrismaClient();

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { locale: true },
  });

  return user?.locale ?? null;
}

export const dbUserRead = async (id: string): Promise<User> => {
  const prisma = getPrismaClient();
  const user = await prisma.user.findUniqueOrThrow({
    where: { id },
    include: userWithRolesInclude,
  });
  return dbUserToDomain(user);
};

export async function dbUserReadIdByPcId(pcId: number): Promise<string | null> {
  const prisma = getPrismaClient();
  const user = await prisma.user.findUnique({
    where: { pcId },
    select: { id: true },
  });
  return user?.id ?? null;
}

export async function dbUserReadPcId(userId: string): Promise<number | null> {
  const prisma = getPrismaClient();
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { pcId: true },
  });
  return user?.pcId ?? null;
}

export async function dbUserReadIdByEmail(email: string): Promise<string | null> {
  const prisma = getPrismaClient();
  const user = await prisma.user.findUnique({
    where: { email: email.trim().toLowerCase() },
    select: { id: true },
  });
  return user?.id ?? null;
}

export type DbUserEmailAndLocale = {
  email: string;
  locale: string | null;
};

export async function dbUserReadEmailAndLocale(userId: string): Promise<DbUserEmailAndLocale | null> {
  const prisma = getPrismaClient();
  return prisma.user.findUnique({
    where: { id: userId },
    select: { email: true, locale: true },
  });
}
