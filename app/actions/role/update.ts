import { AppError } from '@/actions/app.error';
import { Role, RoleCode, RoleUpdate, roleUpdateSchema } from '@/domain/role.model';
import { Permission } from '@/domain/permission.model';
import { dbRoleRead } from '@/storage/role/role.read';
import { dbRoleUpdate } from '@/storage/role/role.update';

const requiredSystemPermission = (code: string): Permission => (code === RoleCode.VOLUNTEER ? Permission.VOLUNTEER : Permission.ADMIN);

export const updateRole = async (input: RoleUpdate): Promise<Role> => {
  const validated = roleUpdateSchema.parse(input);
  const existing = await dbRoleRead(validated.id);
  const required = existing.system ? requiredSystemPermission(existing.code) : null;

  if (required && !validated.permissions.includes(required)) {
    throw new AppError('system_role', 'A built-in role must keep its permission.', 409);
  }

  return dbRoleUpdate(validated);
};
