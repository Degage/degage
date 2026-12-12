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
import { RoleCode } from '@/domain/role.model';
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
      code: RoleCode.ADMINISTRATOR,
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
      code: RoleCode.VOLUNTEER,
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

  it('rejects adding admin to the volunteer role', async () => {
    vi.mocked(dbRoleRead).mockResolvedValueOnce({
      id: roleId,
      code: RoleCode.VOLUNTEER,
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
        permissions: [Permission.VOLUNTEER, Permission.ADMIN],
      }),
    ).rejects.toMatchObject({ code: 'system_role', httpStatus: 409 } satisfies Partial<AppError>);
    expect(dbRoleUpdate).not.toHaveBeenCalled();
  });

  it('keeps the volunteer role without admin access', async () => {
    const role = {
      id: roleId,
      code: RoleCode.VOLUNTEER,
      name: 'Vrijwilliger',
      description: 'Opens the volunteer area.',
      system: true,
      permissions: [Permission.VOLUNTEER],
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    vi.mocked(dbRoleRead).mockResolvedValueOnce({ ...role, name: 'Volunteer' });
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

  it('updates permissions on a custom role', async () => {
    const role = {
      id: roleId,
      code: 'desk',
      name: 'Desk',
      description: '',
      system: false,
      permissions: [Permission.VOLUNTEER, Permission.ADMIN],
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    vi.mocked(dbRoleRead).mockResolvedValueOnce({ ...role, permissions: [Permission.VOLUNTEER] });
    vi.mocked(dbRoleUpdate).mockResolvedValueOnce(role);

    await expect(
      updateRole({
        id: roleId,
        name: role.name,
        description: role.description,
        permissions: [Permission.VOLUNTEER, Permission.ADMIN],
      }),
    ).resolves.toEqual(role);
  });

  it('treats reordered permissions as unchanged', async () => {
    const role = {
      id: roleId,
      code: RoleCode.VOLUNTEER,
      name: 'Volunteer',
      description: '',
      system: true,
      permissions: [Permission.VOLUNTEER, Permission.ADMIN],
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    vi.mocked(dbRoleRead).mockResolvedValueOnce(role);
    vi.mocked(dbRoleUpdate).mockResolvedValueOnce(role);

    await expect(
      updateRole({
        id: roleId,
        name: role.name,
        description: 'Renamed note',
        permissions: [Permission.ADMIN, Permission.VOLUNTEER],
      }),
    ).resolves.toEqual(role);
  });
});
