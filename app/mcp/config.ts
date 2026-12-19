import { Permission } from '@/domain/permission.model';
import { betterAuthRoleValues } from '@/domain/better-auth-role.model';

export const isMcpEnabled = (): boolean => process.env.MCP_ENABLED === 'true';

export const betterAuthBaseUrl = (): string => (process.env.BETTER_AUTH_URL ?? '').replace(/\/$/, '');

export const betterAuthIssuer = (): string => `${betterAuthBaseUrl()}/api/auth`;

export const mcpPath = '/mcp';

export const mcpAudience = (): string => `${betterAuthBaseUrl()}${mcpPath}`;

export const mcpResourceMetadataPath = '/.well-known/oauth-protected-resource/mcp';

export const mcpServerName = 'deg-mcp';

export const mcpRoleScope = (role: string): `mcp:${string}` => `mcp:${role}`;

export const mcpRoleScopes = betterAuthRoleValues.map(mcpRoleScope);

export const mcpOidcScopes = ['openid', 'profile', 'email', 'offline_access'] as const;

export const carSharingReadScope = 'mcp:car-sharing:read';
export const carSharingWriteScope = 'mcp:car-sharing:write';
export const carSharingScopes = [carSharingReadScope, carSharingWriteScope] as const;
export const oauthProviderScopes = [...mcpOidcScopes, ...mcpRoleScopes, ...carSharingScopes];

export const grantableMcpScopesForPermissions = (permissions: readonly string[] | null | undefined): string[] => {
  const scopes = [mcpRoleScope('user')];
  if (permissions?.includes(Permission.ADMIN)) {
    scopes.push(mcpRoleScope('admin'));
  }
  return [...scopes, ...carSharingScopes];
};

export const filterGrantableScopes = (requestedScopes: string[], permissions: readonly string[] | null | undefined): string[] => {
  const grantableMcp = new Set(grantableMcpScopesForPermissions(permissions));
  return requestedScopes.filter((scope) => !scope.startsWith('mcp:') || grantableMcp.has(scope));
};
