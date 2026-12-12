'use client';

import { useMemo } from 'react';

import { Permission, isPermission } from '@/domain/permission.model';

import { authClient } from './auth';

const permissionsFromSession = (session: ReturnType<typeof authClient.useSession>['data']): Permission[] => {
  const raw = (session?.user as { permissions?: unknown } | undefined)?.permissions;
  if (!Array.isArray(raw)) return [];
  return raw.filter((permission): permission is Permission => typeof permission === 'string' && isPermission(permission));
};

export const useAccess = () => {
  const { data: session, isPending } = authClient.useSession();
  const permissions = useMemo(() => permissionsFromSession(session), [session]);

  return useMemo(
    () => ({
      permissions,
      isPending,
      hasPermission: (permission: Permission) => permissions.includes(permission),
      hasAnyPermission: permissions.length > 0,
    }),
    [permissions, isPending],
  );
};
