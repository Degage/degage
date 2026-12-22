import * as z from 'zod';

export const Permission = {
  ADMIN: 'admin',
  VOLUNTEER: 'volunteer',
  INFOSESSION_HOST: 'infosession-host',
  INFOSESSION_ADMIN: 'infosession-admin',
} as const;

export type Permission = (typeof Permission)[keyof typeof Permission];

export const permissionValues = Object.values(Permission) as [Permission, ...Permission[]];

export const permissionSchema = z.enum(permissionValues);

export const isPermission = (value: string): value is Permission => {
  return (permissionValues as readonly string[]).includes(value);
};

export type UserAccess = {
  id: string;
  banned?: boolean | null;
  permissions: readonly Permission[];
};
