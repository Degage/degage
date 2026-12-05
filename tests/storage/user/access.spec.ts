import { afterEach, describe, expect, it, vi } from 'vitest';

vi.unmock('@/storage/user/access');

vi.mock('@/storage/utils', () => ({
  getPrismaClient: vi.fn(),
}));

import { ADMINISTRATOR_ROLE_CODE } from '@/domain/role.model';
import { Permission } from '@/domain/permission.model';
import { dbUserCountActiveAdministrators, dbUserReadAccess } from '@/storage/user/access';
import { getPrismaClient } from '@/storage/utils';

const activeAdministratorWhere = {
  userRoles: { some: { role: { code: ADMINISTRATOR_ROLE_CODE } } },
  OR: [{ banned: false }, { banned: null }],
};

describe('dbUserReadAccess', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('returns no permissions for a banned user', async () => {
    const findUnique = vi.fn().mockResolvedValueOnce({
      id: 'user-1',
      banned: true,
      userRoles: [{ role: { permissions: [{ permissionCode: Permission.ADMIN }] } }],
    });
    vi.mocked(getPrismaClient).mockReturnValue({ user: { findUnique } } as never);

    await expect(dbUserReadAccess('user-1')).resolves.toEqual({
      id: 'user-1',
      banned: true,
      permissions: [],
    });
  });

  it('returns the union of role permissions', async () => {
    const findUnique = vi.fn().mockResolvedValueOnce({
      id: 'user-1',
      banned: false,
      userRoles: [
        { role: { permissions: [{ permissionCode: Permission.ADMIN }, { permissionCode: 'not-a-permission' }] } },
        { role: { permissions: [{ permissionCode: Permission.ADMIN }, { permissionCode: Permission.ADMIN }] } },
      ],
    });
    vi.mocked(getPrismaClient).mockReturnValue({ user: { findUnique } } as never);

    const access = await dbUserReadAccess('user-1');
    expect(access?.permissions).toEqual([Permission.ADMIN]);
  });
});

describe('dbUserCountActiveAdministrators', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('counts non-banned holders of the administrator role', async () => {
    const count = vi.fn().mockResolvedValueOnce(2);
    vi.mocked(getPrismaClient).mockReturnValue({ user: { count } } as never);

    await expect(dbUserCountActiveAdministrators()).resolves.toBe(2);
    expect(count).toHaveBeenCalledWith({ where: activeAdministratorWhere });
  });
});
