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
});
