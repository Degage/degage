import { APIError } from 'better-auth/api';
import { Permission, type UserAccess } from '@/domain/permission.model';
import { hasPermission } from '@/domain/permission.utils';
import { dbUserReadAccess } from '@/storage/user/access';
import { dbUserReadAuthContext } from '@/storage/user/user.read-auth';

export type McpAuthContext = {
  userId: string;
  emailVerified: boolean;
  banned: boolean;
  permissions: readonly Permission[];
  scopes: string[];
  clientId: string;
};

export type McpToolGateResult = { ok: true } | { ok: false; reason: 'banned' | 'unverified' | 'forbidden_scope' | 'forbidden_role' };

export const parseScopes = (scopes: string | string[] | undefined): string[] => {
  if (!scopes) return [];
  if (Array.isArray(scopes)) return scopes;
  return scopes.split(/\s+/).filter(Boolean);
};

export const canUseMcpTools = (ctx: McpAuthContext, requiredScope: string, permission?: Permission): McpToolGateResult => {
  if (ctx.banned) return { ok: false, reason: 'banned' };
  if (!ctx.emailVerified) return { ok: false, reason: 'unverified' };
  if (!ctx.scopes.includes(requiredScope)) return { ok: false, reason: 'forbidden_scope' };
  const access: UserAccess = { id: ctx.userId, banned: ctx.banned, permissions: ctx.permissions };
  if (permission && !hasPermission(access, permission)) {
    return { ok: false, reason: 'forbidden_role' };
  }
  return { ok: true };
};

export const mcpToolGateErrorMessage = (reason: Exclude<McpToolGateResult, { ok: true }>['reason']): string => {
  switch (reason) {
    case 'banned':
      return 'Your account is banned.';
    case 'unverified':
      return 'Verify your email before using MCP tools.';
    case 'forbidden_scope':
      return 'This token does not include the required MCP scope.';
    case 'forbidden_role':
      return 'You do not have permission to use this tool.';
    default:
      return 'Access denied.';
  }
};

export const assertUserCanReceiveOAuthToken = async (userId: string): Promise<void> => {
  const user = await dbUserReadAuthContext(userId);

  if (user?.banned) {
    throw new APIError('FORBIDDEN', { message: 'Account banned' });
  }
};

export const loadMcpAuthContext = async (params: {
  userId: string;
  scopes: string | string[] | undefined;
  clientId?: string;
}): Promise<McpAuthContext | null> => {
  const user = await dbUserReadAuthContext(params.userId);

  if (!user) return null;

  const access = await dbUserReadAccess(user.id);

  return {
    userId: user.id,
    emailVerified: user.emailVerified,
    banned: user.banned ?? false,
    permissions: access?.permissions ?? [],
    scopes: parseScopes(params.scopes),
    clientId: params.clientId ?? '',
  };
};
