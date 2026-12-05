import { ADMINISTRATOR_ROLE_CODE } from '@/domain/role.model';
import { Permission, type UserAccess, isPermission } from '@/domain/permission.model';
import { getPrismaClient } from '@/storage/utils';

export const dbUserReadAccess = async (userId: string): Promise<UserAccess | null> => {
  const prisma = getPrismaClient();
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      banned: true,
      userRoles: {
        select: {
          role: {
            select: {
              permissions: { select: { permissionCode: true } },
            },
          },
        },
      },
    },
  });

  if (!user) return null;
  if (user.banned) {
    return { id: user.id, banned: true, permissions: [] };
  }

  const permissions = new Set<Permission>();
  for (const userRole of user.userRoles) {
    for (const permission of userRole.role.permissions) {
      if (isPermission(permission.permissionCode)) {
        permissions.add(permission.permissionCode);
      }
    }
  }

  return { id: user.id, banned: false, permissions: [...permissions] };
};

export const dbUserPermissionCodes = async (userId: string): Promise<Permission[]> => {
  const access = await dbUserReadAccess(userId);
  return access ? [...access.permissions] : [];
};

const activeAdministratorWhere = {
  userRoles: { some: { role: { code: ADMINISTRATOR_ROLE_CODE } } },
  OR: [{ banned: false }, { banned: null }],
};

export const dbUserCountActiveAdministrators = async (): Promise<number> => {
  const prisma = getPrismaClient();
  return prisma.user.count({ where: activeAdministratorWhere });
};

export const dbUserReadOldestAdministrator = async (): Promise<{ id: string } | null> => {
  const prisma = getPrismaClient();
  return prisma.user.findFirst({
    where: activeAdministratorWhere,
    orderBy: { createdAt: 'asc' },
    select: { id: true },
  });
};
