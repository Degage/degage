import { AppError } from '@/actions/app.error';
import { ADMINISTRATOR_ROLE_CODE } from '@/domain/role.model';
import { Permission, type UserAccess } from '@/domain/permission.model';
import { hasPermission } from '@/domain/permission.utils';
import { User, userSchema } from '@/domain/user.model';
import { dbUserCountActiveAdministrators } from '@/storage/user/access';
import { dbRolesByIds } from '@/storage/role/role.read';
import { dbUserRead } from '@/storage/user/user.read';
import { dbUserUpdate } from '@/storage/user/user.update';

const sameRoleIds = (left: { id: string }[], right: { id: string }[]): boolean => {
  if (left.length !== right.length) return false;
  const rightIds = new Set(right.map((role) => role.id));
  return left.every((role) => rightIds.has(role.id));
};

export const updateUser = async (user: User, caller: UserAccess): Promise<User> => {
  const validated = userSchema.parse(user);
  const existing = await dbUserRead(validated.id);
  const rolesChanged = !sameRoleIds(existing.roles, validated.roles);

  if (rolesChanged && !hasPermission(caller, Permission.ADMIN)) {
    throw new AppError('forbidden', 'You cannot change roles.', 403);
  }

  const knownRoles = await dbRolesByIds([...new Set([...existing.roles, ...validated.roles].map((role) => role.id))]);
  if (validated.roles.some((role) => !knownRoles.some((known) => known.id === role.id))) {
    throw new AppError('unknown_role', 'One or more roles do not exist.', 400);
  }

  const administratorIds = new Set(knownRoles.filter((role) => role.code === ADMINISTRATOR_ROLE_CODE).map((role) => role.id));
  const hadAdministrator = existing.roles.some((role) => administratorIds.has(role.id));
  const keepsAdministrator = validated.roles.some((role) => administratorIds.has(role.id));
  const wasActive = existing.banned !== true;
  const staysActive = validated.banned !== true;
  const losesActiveAdministrator = wasActive && hadAdministrator && !(keepsAdministrator && staysActive);

  if (losesActiveAdministrator) {
    const activeAdministratorCount = await dbUserCountActiveAdministrators();
    if (activeAdministratorCount <= 1) {
      throw new AppError('last_admin', 'Cannot remove the last remaining administrator.', 409);
    }
  }

  return dbUserUpdate(validated);
};
