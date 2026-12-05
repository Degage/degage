import { ADMINISTRATOR_ROLE_CODE } from '@/domain/role.model';
import { permissionValues } from '@/domain/permission.model';
import { PrismaClient } from '@/storage/client/client';

export const seedAccessRoles = async (prisma: PrismaClient): Promise<void> => {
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

  const betterAuthAdmins = await prisma.user.findMany({
    where: {
      role: 'admin',
      OR: [{ banned: false }, { banned: null }],
    },
    select: { id: true },
  });

  for (const admin of betterAuthAdmins) {
    await prisma.userRole.upsert({
      where: { userId_roleId: { userId: admin.id, roleId: administrator.id } },
      create: { userId: admin.id, roleId: administrator.id },
      update: {},
    });
  }
};
