import { describe, expect, it } from 'vitest';

import { Permission } from '@/domain/permission.model';
import { RoleCode } from '@/domain/role.model';
import { seedAccessRoles } from '../../seeding/seed-access-roles';

type RoleRow = {
  id: string;
  code: string;
  name: string;
  description: string;
  system: boolean;
};

type UserRow = {
  id: string;
  role: string | null;
  banned: boolean | null;
};

const createPrisma = (users: UserRow[] = []) => {
  const permissions = new Set<string>();
  const roles = new Map<string, RoleRow>();
  const rolePermissions = new Set<string>();
  const userRoles = new Set<string>();
  let roleSequence = 1;
  let administratorGrants = 0;

  const prisma = {
    permission: {
      upsert: async ({ create }: { create: { code: string } }) => {
        permissions.add(create.code);
      },
    },
    role: {
      findUnique: async ({ where }: { where: { code: string } }) => {
        const role = roles.get(where.code);
        return role ? { id: role.id } : null;
      },
      upsert: async ({ where, create, update }: { where: { code: string }; create: Omit<RoleRow, 'id'>; update: { system: boolean } }) => {
        const existing = roles.get(where.code);
        if (existing) {
          existing.system = update.system;
          return existing;
        }
        const created = { ...create, id: `role-${roleSequence}` };
        roleSequence += 1;
        roles.set(where.code, created);
        return created;
      },
    },
    rolePermission: {
      upsert: async ({ create }: { create: { roleId: string; permissionCode: string } }) => {
        rolePermissions.add(`${create.roleId}:${create.permissionCode}`);
      },
    },
    user: {
      findMany: async () => users.filter((user) => user.role === 'admin' && user.banned !== true).map((user) => ({ id: user.id })),
    },
    userRole: {
      upsert: async ({ create }: { create: { userId: string; roleId: string } }) => {
        administratorGrants += 1;
        userRoles.add(`${create.userId}:${create.roleId}`);
      },
    },
  };

  return {
    prisma,
    permissions,
    roles,
    rolePermissions,
    userRoles,
    grants: () => administratorGrants,
  };
};

const permissionKeys = (roles: Map<string, RoleRow>, rolePermissions: Set<string>, code: string): string[] => {
  const role = roles.get(code);
  if (!role) return [];
  return [...rolePermissions].filter((key) => key.startsWith(`${role.id}:`)).map((key) => key.slice(role.id.length + 1));
};

describe('seedAccessRoles', () => {
  it('creates the volunteer role and assigns administrator only on the first seed', async () => {
    const store = createPrisma([
      { id: 'active-admin', role: 'admin', banned: false },
      { id: 'banned-admin', role: 'admin', banned: true },
      { id: 'member', role: 'user', banned: false },
    ]);

    await seedAccessRoles(store.prisma as never);
    await seedAccessRoles(store.prisma as never);

    expect([...store.permissions].sort()).toEqual(
      [Permission.ADMIN, Permission.VOLUNTEER, Permission.INFOSESSION_HOST, Permission.INFOSESSION_ADMIN].sort(),
    );
    expect(store.roles.get(RoleCode.ADMINISTRATOR)).toMatchObject({
      name: 'Administrator',
      system: true,
    });
    expect(store.roles.get(RoleCode.VOLUNTEER)).toMatchObject({
      name: 'Volunteer',
      description: 'Opens the volunteer area.',
      system: true,
    });
    expect(permissionKeys(store.roles, store.rolePermissions, RoleCode.ADMINISTRATOR)).toEqual([Permission.ADMIN]);
    expect(permissionKeys(store.roles, store.rolePermissions, RoleCode.VOLUNTEER)).toEqual([Permission.VOLUNTEER]);
    expect(store.roles.get(RoleCode.INFOSESSION_HOST)).toMatchObject({ name: 'Infosession host', system: true });
    expect(permissionKeys(store.roles, store.rolePermissions, RoleCode.INFOSESSION_HOST).sort()).toEqual(
      [Permission.VOLUNTEER, Permission.INFOSESSION_HOST].sort(),
    );

    const administrator = store.roles.get(RoleCode.ADMINISTRATOR);
    expect([...store.userRoles]).toEqual([`active-admin:${administrator?.id}`]);
    expect(store.grants()).toBe(1);
  });

  it('does not assign administrator again when that role already exists', async () => {
    const store = createPrisma([{ id: 'former-admin', role: 'admin', banned: false }]);
    store.roles.set(RoleCode.ADMINISTRATOR, {
      id: 'existing-administrator',
      code: RoleCode.ADMINISTRATOR,
      name: 'Administrator',
      description: 'Full access to the admin area.',
      system: true,
    });

    await seedAccessRoles(store.prisma as never);

    expect(store.roles.has(RoleCode.VOLUNTEER)).toBe(true);
    expect(permissionKeys(store.roles, store.rolePermissions, RoleCode.VOLUNTEER)).toEqual([Permission.VOLUNTEER]);
    expect(permissionKeys(store.roles, store.rolePermissions, RoleCode.ADMINISTRATOR)).toEqual([Permission.ADMIN]);
    expect(store.userRoles.size).toBe(0);
    expect(store.grants()).toBe(0);
  });
});
