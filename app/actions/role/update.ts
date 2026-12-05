import { AppError } from '@/actions/app.error';
import { Role, RoleUpdate, roleUpdateSchema } from '@/domain/role.model';
import { Permission } from '@/domain/permission.model';
import { dbRoleRead } from '@/storage/role/role.read';
import { dbRoleUpdate } from '@/storage/role/role.update';

export const updateRole = async (input: RoleUpdate): Promise<Role> => {
  const validated = roleUpdateSchema.parse(input);
  const existing = await dbRoleRead(validated.id);

  if (existing.system && !validated.permissions.includes(Permission.ADMIN)) {
    throw new AppError('system_role', 'The administrator role must keep the admin permission.', 409);
  }

  return dbRoleUpdate(validated);
};
