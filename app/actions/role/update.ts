import { AppError } from '@/actions/app.error';
import { Role, RoleUpdate, roleUpdateSchema } from '@/domain/role.model';
import { dbRoleRead } from '@/storage/role/role.read';
import { dbRoleUpdate } from '@/storage/role/role.update';

const samePermissions = (left: readonly string[], right: readonly string[]): boolean => {
  const leftSet = new Set(left);
  const rightSet = new Set(right);
  if (leftSet.size !== rightSet.size) return false;
  return [...leftSet].every((permission) => rightSet.has(permission));
};

export const updateRole = async (input: RoleUpdate): Promise<Role> => {
  const validated = roleUpdateSchema.parse(input);
  const existing = await dbRoleRead(validated.id);

  if (existing.system && !samePermissions(existing.permissions, validated.permissions)) {
    throw new AppError('system_role', 'A built-in role cannot change its permissions.', 409);
  }

  return dbRoleUpdate(validated);
};
