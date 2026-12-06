import { Permission, type UserAccess } from './permission.model';

export const hasPermission = (user: UserAccess | null | undefined, permission: Permission): boolean => {
  if (!user || user.banned) return false;
  return user.permissions.includes(permission);
};

export const hasAnyPermission = (user: UserAccess | null | undefined, permissions: readonly Permission[]): boolean => {
  if (!user || user.banned) return false;
  return permissions.some((permission) => user.permissions.includes(permission));
};

export const hasStaffAccess = (user: UserAccess | null | undefined): boolean => {
  if (!user || user.banned) return false;
  return user.permissions.length > 0;
};
