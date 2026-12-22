'use client';

import { Permission } from '@/domain/permission.model';
import { useAccess } from '@/app/lib/role';

export function useIsInfosessionAdmin(): boolean {
  const { hasPermission } = useAccess();
  return hasPermission(Permission.ADMIN) || hasPermission(Permission.INFOSESSION_ADMIN);
}
