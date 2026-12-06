import { afterEach, describe, expect, it, vi } from 'vitest';
import { ZodError } from 'zod';

vi.mock('@/storage/user/user.read', () => ({
  dbUserRead: vi.fn(),
}));

vi.mock('@/storage/user/user.update', () => ({
  dbUserUpdate: vi.fn(),
}));

vi.mock('@/storage/role/role.read', () => ({
  dbRolesByIds: vi.fn(),
}));

vi.mock('@/storage/user/access', () => ({
  dbUserCountActiveAdministrators: vi.fn(),
}));

import { AppError } from '@/actions/app.error';
import { updateUser } from '@/actions/user/update';
import { ADMINISTRATOR_ROLE_CODE } from '@/domain/role.model';
import { Permission, type UserAccess } from '@/domain/permission.model';
import { dbUserCountActiveAdministrators } from '@/storage/user/access';
import { dbRolesByIds } from '@/storage/role/role.read';
import { dbUserRead } from '@/storage/user/user.read';
import { dbUserUpdate } from '@/storage/user/user.update';
import { user } from '../../builders/user.builder';

const administratorRoleId = '550e8400-e29b-41d4-a716-446655440010';
const memberRoleId = '550e8400-e29b-41d4-a716-446655440011';

const administratorRole = { id: administratorRoleId, code: ADMINISTRATOR_ROLE_CODE, name: 'Administrator' };
const memberRole = { id: memberRoleId, code: 'member', name: 'Member' };

const caller: UserAccess = {
  id: 'caller-1',
  banned: false,
  permissions: [Permission.ADMIN, Permission.ADMIN],
};

describe('updateUser', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('validates and persists an updated user', async () => {
    const existing = user({ roles: [] });
    const updated = user({ roles: [], name: 'Renamed' });
    vi.mocked(dbUserRead).mockResolvedValueOnce(existing);
    vi.mocked(dbRolesByIds).mockResolvedValueOnce([]);
    vi.mocked(dbUserUpdate).mockResolvedValueOnce(updated);

    const result = await updateUser(updated, caller);

    expect(dbUserRead).toHaveBeenCalledWith(updated.id);
    expect(dbUserCountActiveAdministrators).not.toHaveBeenCalled();
    expect(dbUserUpdate).toHaveBeenCalledWith(updated);
    expect(result).toEqual(updated);
  });

  it('allows removing the administrator role when another administrator remains', async () => {
    const existing = user({ roles: [administratorRole] });
    const updated = user({ roles: [memberRole] });
    vi.mocked(dbUserRead).mockResolvedValueOnce(existing);
    vi.mocked(dbRolesByIds).mockResolvedValueOnce([administratorRole, memberRole]);
    vi.mocked(dbUserCountActiveAdministrators).mockResolvedValueOnce(2);
    vi.mocked(dbUserUpdate).mockResolvedValueOnce(updated);

    await expect(updateUser(updated, caller)).resolves.toEqual(updated);
    expect(dbUserCountActiveAdministrators).toHaveBeenCalledTimes(1);
    expect(dbUserUpdate).toHaveBeenCalledWith(updated);
  });

  it('rejects removing the administrator role from the last remaining holder', async () => {
    const existing = user({ roles: [administratorRole] });
    const updated = user({ roles: [memberRole] });
    vi.mocked(dbUserRead).mockResolvedValueOnce(existing);
    vi.mocked(dbRolesByIds).mockResolvedValueOnce([administratorRole, memberRole]);
    vi.mocked(dbUserCountActiveAdministrators).mockResolvedValueOnce(1);

    await expect(updateUser(updated, caller)).rejects.toMatchObject({
      code: 'last_admin',
      httpStatus: 409,
    } satisfies Partial<AppError>);
    expect(dbUserUpdate).not.toHaveBeenCalled();
  });

  it('rejects banning the last remaining administrator', async () => {
    const existing = user({ roles: [administratorRole], banned: false });
    const updated = user({ roles: [administratorRole], banned: true });
    vi.mocked(dbUserRead).mockResolvedValueOnce(existing);
    vi.mocked(dbRolesByIds).mockResolvedValueOnce([administratorRole]);
    vi.mocked(dbUserCountActiveAdministrators).mockResolvedValueOnce(1);

    await expect(updateUser(updated, caller)).rejects.toBeInstanceOf(AppError);
    expect(dbUserUpdate).not.toHaveBeenCalled();
  });

  it('rejects a role change without role management', async () => {
    const existing = user({ roles: [] });
    const updated = user({ roles: [memberRole] });
    vi.mocked(dbUserRead).mockResolvedValueOnce(existing);

    await expect(updateUser(updated, { ...caller, permissions: [] })).rejects.toMatchObject({
      code: 'forbidden',
      httpStatus: 403,
    } satisfies Partial<AppError>);
    expect(dbUserUpdate).not.toHaveBeenCalled();
  });

  it('throws ZodError when the payload is invalid', async () => {
    await expect(updateUser(user({ name: '' }), caller)).rejects.toThrow(ZodError);
    expect(dbUserRead).not.toHaveBeenCalled();
    expect(dbUserUpdate).not.toHaveBeenCalled();
  });
});
