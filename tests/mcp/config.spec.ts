import { afterEach, describe, expect, it } from 'vitest';
import { Permission } from '@/domain/permission.model';
import { filterConsentScopes } from '@/app/components/auth/lib/oauth-flow';
import {
  betterAuthIssuer,
  carSharingReadScope,
  carSharingWriteScope,
  filterGrantableScopes,
  grantableMcpScopesForPermissions,
  isMcpEnabled,
  mcpAudience,
  mcpPath,
  mcpRoleScope,
  mcpRoleScopes,
  oauthProviderScopes,
} from '@/mcp/config';

describe('mcp config', () => {
  const originalMcpEnabled = process.env.MCP_ENABLED;
  const originalAuthUrl = process.env.BETTER_AUTH_URL;

  afterEach(() => {
    process.env.MCP_ENABLED = originalMcpEnabled;
    process.env.BETTER_AUTH_URL = originalAuthUrl;
  });

  it('isMcpEnabled is false by default', () => {
    delete process.env.MCP_ENABLED;
    expect(isMcpEnabled()).toBe(false);
  });

  it('isMcpEnabled is true when env is true', () => {
    process.env.MCP_ENABLED = 'true';
    expect(isMcpEnabled()).toBe(true);
  });

  it('derives audience and issuer from BETTER_AUTH_URL', () => {
    process.env.BETTER_AUTH_URL = 'http://localhost:3000/';
    expect(mcpPath).toBe('/mcp');
    expect(mcpAudience()).toBe('http://localhost:3000/mcp');
    expect(betterAuthIssuer()).toBe('http://localhost:3000/api/auth');
  });

  it('defines role-based scopes', () => {
    expect(mcpRoleScopes).toEqual(['mcp:admin', 'mcp:user']);
    expect(oauthProviderScopes).toContain('openid');
    expect(oauthProviderScopes).toContain(mcpRoleScope('user'));
  });

  it('filters grantable scopes by permission', () => {
    expect(grantableMcpScopesForPermissions([Permission.ADMIN])).toEqual(['mcp:user', 'mcp:admin', carSharingReadScope, carSharingWriteScope]);
    expect(grantableMcpScopesForPermissions([])).toEqual(['mcp:user', carSharingReadScope, carSharingWriteScope]);
    expect(filterGrantableScopes(['openid', 'mcp:user', 'mcp:admin', carSharingReadScope], [])).toEqual([
      'openid',
      'mcp:user',
      carSharingReadScope,
    ]);
  });

  it('only submits scopes actually requested by the OAuth client', () => {
    expect(filterConsentScopes(`${carSharingReadScope} mcp:admin`, [])).toBe(carSharingReadScope);
    expect(filterConsentScopes(`openid ${carSharingReadScope} ${carSharingWriteScope}`, [])).toBe(
      `openid ${carSharingReadScope} ${carSharingWriteScope}`,
    );
  });
});
