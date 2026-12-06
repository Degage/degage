import { ADMINISTRATOR_ROLE_CODE } from '@/domain/role.model';
import { permissionValues } from '@/domain/permission.model';
import { PrismaClient } from '@/storage/client/client';

const grantAdministratorRole = async (prisma: PrismaClient, userId: string, roleId: string): Promise<void> => {
  await prisma.userRole.upsert({
    where: { userId_roleId: { userId, roleId } },
    create: { userId, roleId },
    update: {},
  });
};

export const assignAdministratorRole = async (prisma: PrismaClient, userId: string): Promise<void> => {
  const administrator = await prisma.role.findUnique({
    where: { code: ADMINISTRATOR_ROLE_CODE },
    select: { id: true },
  });
  if (!administrator) return;
  await grantAdministratorRole(prisma, userId, administrator.id);
};

export const seedAccessRoles = async (prisma: PrismaClient): Promise<void> => {
  const existingPermissions = await prisma.permission.count({
    where: { code: { in: [...permissionValues] } },
  });
  const existingAdministrator = await prisma.role.findUnique({
    where: { code: ADMINISTRATOR_ROLE_CODE },
    select: { id: true },
  });
  const existingRolePermissions = existingAdministrator
    ? await prisma.rolePermission.count({
        where: { roleId: existingAdministrator.id, permissionCode: { in: [...permissionValues] } },
      })
    : 0;

  for (const code of permissionValues) {
    await prisma.permission.upsert({
      where: { code },
      create: { code },
      update: {},
    });
  }

  const administrator = await prisma.role.upsert({
    where: { code: ADMINISTRATOR_ROLE_CODE },
    create: {
      code: ADMINISTRATOR_ROLE_CODE,
      name: 'Administrator',
      description: 'Full access to the admin area.',
      system: true,
    },
    update: { system: true },
  });

  for (const permissionCode of permissionValues) {
    await prisma.rolePermission.upsert({
      where: { roleId_permissionCode: { roleId: administrator.id, permissionCode } },
      create: { roleId: administrator.id, permissionCode },
      update: {},
    });
  }

  const insertedCatalog =
    existingPermissions < permissionValues.length || existingAdministrator === null || existingRolePermissions < permissionValues.length;
  if (!insertedCatalog) return;

  const betterAuthAdmins = await prisma.user.findMany({
    where: {
      role: 'admin',
      OR: [{ banned: false }, { banned: null }],
    },
    select: { id: true },
  });

  for (const admin of betterAuthAdmins) {
    await grantAdministratorRole(prisma, admin.id, administrator.id);
  }
};
