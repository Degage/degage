import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/storage/role/role.read', () => ({
  dbRoleRead: vi.fn(),
}));

vi.mock('@/storage/role/role.delete', () => ({
  dbRoleDelete: vi.fn(),
}));

import { AppError } from '@/actions/app.error';
import { deleteRole } from '@/actions/role/delete';
import { Permission } from '@/domain/permission.model';
import { dbRoleDelete } from '@/storage/role/role.delete';
import { dbRoleRead } from '@/storage/role/role.read';

const roleId = '550e8400-e29b-41d4-a716-446655440020';

describe('deleteRole', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('rejects deleting the system role', async () => {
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

    await expect(deleteRole(roleId)).rejects.toMatchObject({
      code: 'system_role',
      httpStatus: 409,
    } satisfies Partial<AppError>);
    expect(dbRoleDelete).not.toHaveBeenCalled();
  });
});
