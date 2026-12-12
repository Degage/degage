import { User } from '@/domain/user.model';
import { getPrismaClient } from '@/storage/utils';
import { dbUserToDomain, userToDbUpdate, userWithRolesInclude } from './user.mappers';

export async function dbUserUpdateLocale(userId: string, locale: string): Promise<void> {
  const prisma = getPrismaClient();

  await prisma.user.update({
    where: { id: userId },
    data: { locale },
  });
}

export const dbUserUpdate = async (user: User): Promise<User> => {
  const prisma = getPrismaClient();
  const updated = await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: user.id },
      data: userToDbUpdate(user),
    });
    await tx.userRole.deleteMany({ where: { userId: user.id } });
    if (user.roles.length > 0) {
      await tx.userRole.createMany({
        data: user.roles.map((role) => ({ userId: user.id, roleId: role.id })),
      });
    }
    if (user.banned === true) {
      await tx.session.deleteMany({ where: { userId: user.id } });
    }
    return tx.user.findUniqueOrThrow({
      where: { id: user.id },
      include: userWithRolesInclude,
    });
  });
  return dbUserToDomain(updated);
};
