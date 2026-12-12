import { vi } from 'vitest';

const staffId = /admin/i;
const knownStaffIds = new Set(['550e8400-e29b-41d4-a716-446655440098']);

vi.mock('@/storage/user/access', async () => {
  const { permissionValues } = await import('@/domain/permission.model');
  const { BetterAuthRole } = await import('@/domain/better-auth-role.model');

  const sessionUser = async (userId: string) => {
    try {
      const { auth } = await import('@/auth');
      const getSession = auth?.api?.getSession as { mock?: { results: Array<{ type: string; value: unknown }> } } | undefined;
      const results = getSession?.mock?.results;
      if (!results) return null;
      for (let index = results.length - 1; index >= 0; index -= 1) {
        const entry = results[index];
        if (entry.type !== 'return') continue;
        const session = (await entry.value) as {
          user?: { id?: string; role?: string | null; banned?: boolean | null };
        } | null;
        if (session?.user?.id === userId) return session.user;
      }
    } catch {
      return null;
    }
    return null;
  };

  const dbUserReadAccess = vi.fn(async (userId: string) => {
    const user = await sessionUser(userId);
    if (user?.banned) return { id: userId, banned: true, permissions: [] as string[] };
    const staffFromSession = user?.role === BetterAuthRole.ADMIN;
    const staffFromId = !user && (staffId.test(userId) || knownStaffIds.has(userId));
    return {
      id: userId,
      banned: false,
      permissions: staffFromSession || staffFromId ? [...permissionValues] : [],
    };
  });

  return {
    dbUserReadAccess,
    dbUserPermissionCodes: vi.fn(async (userId: string) => (await dbUserReadAccess(userId))?.permissions ?? []),
    dbUserCountActiveAdministrators: vi.fn(async () => 2),
    dbUserReadOldestAdministrator: vi.fn(async () => null),
  };
});
