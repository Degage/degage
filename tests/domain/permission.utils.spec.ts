import { describe, expect, it } from 'vitest';
import { Permission, permissionValues } from '@/domain/permission.model';
import { hasAnyPermission, hasPermission, hasStaffAccess } from '@/domain/permission.utils';
import type { UserAccess } from '@/domain/permission.model';

const access = (permissions: Permission[], banned = false): UserAccess => ({
  id: 'user-1',
  banned,
  permissions,
});

describe('permission catalog', () => {
  it('uses unique codes', () => {
    expect(new Set(permissionValues).size).toBe(permissionValues.length);
    expect(permissionValues).toEqual([Permission.ADMIN, Permission.VOLUNTEER, Permission.INFOSESSION_HOST, Permission.INFOSESSION_ADMIN]);
  });
});

describe('permission checks', () => {
  it('grants a permission the user holds', () => {
    expect(hasPermission(access([Permission.ADMIN]), Permission.ADMIN)).toBe(true);
    expect(hasPermission(access([Permission.VOLUNTEER]), Permission.VOLUNTEER)).toBe(true);
    expect(hasPermission(access([Permission.VOLUNTEER]), Permission.ADMIN)).toBe(false);
  });

  it('denies admin when the user has no permissions', () => {
    expect(hasPermission(access([]), Permission.ADMIN)).toBe(false);
  });

  it('gives a banned user no permissions', () => {
    const banned = access([Permission.ADMIN, Permission.ADMIN], true);
    expect(hasPermission(banned, Permission.ADMIN)).toBe(false);
    expect(hasAnyPermission(banned, permissionValues)).toBe(false);
    expect(hasStaffAccess(banned)).toBe(false);
  });

  it('gives a missing user no permissions', () => {
    expect(hasPermission(null, Permission.ADMIN)).toBe(false);
    expect(hasStaffAccess(undefined)).toBe(false);
  });

  it('treats any permission as staff access', () => {
    expect(hasStaffAccess(access([Permission.ADMIN]))).toBe(true);
    expect(hasStaffAccess(access([Permission.VOLUNTEER]))).toBe(true);
    expect(hasStaffAccess(access([]))).toBe(false);
  });
});
