import { User } from '@/domain/user.model';
import { BetterAuthRole } from '@/domain/better-auth-role.model';
import { Prisma } from '@/storage/client/client';

export const userWithRolesInclude = {
  userRoles: {
    include: { role: true },
  },
} satisfies Prisma.UserInclude;

type DbUserWithRoles = Prisma.UserGetPayload<{ include: typeof userWithRolesInclude }>;

export const dbUserToDomain = (user: DbUserWithRoles): User => {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    emailVerified: user.emailVerified,
    image: user.image,
    locale: user.locale,
    role: user.role as BetterAuthRole | null,
    roles: user.userRoles
      .map((userRole) => ({
        id: userRole.role.id,
        name: userRole.role.name,
        code: userRole.role.code,
      }))
      .sort((left, right) => (left.name ?? left.code ?? '').localeCompare(right.name ?? right.code ?? '')),
    banned: user.banned,
    banReason: user.banReason,
    banExpires: user.banExpires,
    pcId: user.pcId,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
};

export const userToDbUpdate = (user: User): Prisma.UserUpdateInput => {
  const banned = user.banned === true;
  return {
    name: user.name,
    locale: user.locale,
    banned,
    banReason: banned ? user.banReason : null,
    banExpires: banned ? user.banExpires : null,
  };
};
