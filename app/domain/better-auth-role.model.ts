import * as z from 'zod';

export const BetterAuthRole = {
  ADMIN: 'admin',
  USER: 'user',
} as const;

export type BetterAuthRole = (typeof BetterAuthRole)[keyof typeof BetterAuthRole];

export const betterAuthRoleValues = [BetterAuthRole.ADMIN, BetterAuthRole.USER] as const;
export const betterAuthRoleSchema = z.enum(betterAuthRoleValues);

export type UserWithRole = {
  id: string;
  role?: string | null;
  banned?: boolean | null;
};
