import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/storage/role/role.read', () => ({
  dbRoleRead: vi.fn(),
}));

vi.mock('@/storage/role/role.update', () => ({
  dbRoleUpdate: vi.fn(),
}));

import { AppError } from '@/actions/app.error';
import { updateRole } from '@/actions/role/update';
import { Permission } from '@/domain/permission.model';
import { VOLUNTEER_ROLE_CODE } from '@/domain/role.model';
import { dbRoleRead } from '@/storage/role/role.read';
import { dbRoleUpdate } from '@/storage/role/role.update';

const roleId = '550e8400-e29b-41d4-a716-446655440020';

describe('updateRole', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('rejects removing admin from the system role', async () => {
    vi.mocked(dbRoleRead).mockResolvedValueOnce({
      id: roleId,
      code: 'administrator',
      name: 'Administrator',
      description: '',
      system: true,
      permissions: [Permission.ADMIN],
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    await expect(
      updateRole({
        id: roleId,
        name: 'Administrator',
        description: '',
        permissions: [],
      }),
    ).rejects.toMatchObject({ code: 'system_role', httpStatus: 409 } satisfies Partial<AppError>);
    expect(dbRoleUpdate).not.toHaveBeenCalled();
  });

  it('rejects removing volunteer from the volunteer role', async () => {
    vi.mocked(dbRoleRead).mockResolvedValueOnce({
      id: roleId,
      code: VOLUNTEER_ROLE_CODE,
      name: 'Volunteer',
      description: '',
      system: true,
      permissions: [Permission.VOLUNTEER],
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    await expect(
      updateRole({
        id: roleId,
        name: 'Volunteer',
        description: '',
        permissions: [],
      }),
    ).rejects.toMatchObject({ code: 'system_role', httpStatus: 409 } satisfies Partial<AppError>);
    expect(dbRoleUpdate).not.toHaveBeenCalled();
  });

  it('keeps the volunteer role without admin access', async () => {
    const role = {
      id: roleId,
      code: VOLUNTEER_ROLE_CODE,
      name: 'Volunteer',
      description: 'Sees the volunteer area in the app menu.',
      system: true,
      permissions: [Permission.VOLUNTEER],
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    vi.mocked(dbRoleRead).mockResolvedValueOnce(role);
    vi.mocked(dbRoleUpdate).mockResolvedValueOnce(role);

    await expect(
      updateRole({
        id: roleId,
        name: role.name,
        description: role.description,
        permissions: [Permission.VOLUNTEER],
      }),
    ).resolves.toEqual(role);
  });
});
