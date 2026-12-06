import { Permission } from '@/domain/permission.model';
import { hasPermission } from '@/domain/permission.utils';
import { dbUserReadAccess } from '@/storage/user/access';

export const callerHasPermission = async (
  caller: { id: string; banned?: boolean | null } | null | undefined,
  permission: Permission,
): Promise<boolean> => {
  if (!caller || caller.banned) return false;
  const access = await dbUserReadAccess(caller.id);
  return hasPermission(access, permission);
};
