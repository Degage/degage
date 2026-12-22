import { InfosessionStatus } from '@/domain/infosession.model';
import { getPrismaClient } from '@/storage/utils';

export type InfosessionUserOption = { id: string; name: string; email: string };

// Hosts may only find a member they already know: an exact email, or a name prefix of at least three characters.
export const dbInfosessionUserLookup = async (query: string, broad: boolean): Promise<InfosessionUserOption[]> => {
  const prisma = getPrismaClient();
  const q = query.trim();
  if (q.length < 3) return [];
  const where = q.includes('@')
    ? { email: { equals: q.toLowerCase(), mode: 'insensitive' as const } }
    : broad
      ? { OR: [{ name: { contains: q, mode: 'insensitive' as const } }, { email: { contains: q, mode: 'insensitive' as const } }] }
      : { name: { startsWith: q, mode: 'insensitive' as const } };
  return prisma.user.findMany({
    where: { AND: [where, { OR: [{ banned: false }, { banned: null }] }] },
    select: { id: true, name: true, email: true },
    orderBy: { name: 'asc' },
    take: broad ? 20 : 5,
  });
};

export type InfosessionHostRecipient = { userId: string; email: string; name: string; locale: string | null; upcomingCount: number };

export const dbInfosessionHostsWithUpcomingSessions = async (now: Date): Promise<InfosessionHostRecipient[]> => {
  const prisma = getPrismaClient();
  const hosts = await prisma.user.findMany({
    where: { hostedInfosessions: { some: { status: InfosessionStatus.SCHEDULED, scheduledAt: { gte: now } } } },
    select: {
      id: true,
      email: true,
      name: true,
      locale: true,
      _count: { select: { hostedInfosessions: { where: { status: InfosessionStatus.SCHEDULED, scheduledAt: { gte: now } } } } },
    },
  });
  return hosts.map((host) => ({
    userId: host.id,
    email: host.email,
    name: host.name,
    locale: host.locale,
    upcomingCount: host._count.hostedInfosessions,
  }));
};
