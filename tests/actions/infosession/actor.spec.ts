import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/storage/user/access', () => ({ dbUserReadAccess: vi.fn() }));
vi.mock('@/actions/feature-flag/read', () => ({ isFeatureFlagEnabled: vi.fn() }));

import { assertNativeInfosessionsAvailable, canManageInfosession, resolveInfosessionActor } from '@/actions/infosession/actor';
import { InfosessionsDisabledError } from '@/actions/infosession/infosession.errors';
import { isFeatureFlagEnabled } from '@/actions/feature-flag/read';
import { Permission } from '@/domain/permission.model';
import { dbUserReadAccess } from '@/storage/user/access';

describe('infosession actor', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('treats admin and infosession-admin as admins, infosession-host as host', async () => {
    vi.mocked(dbUserReadAccess).mockResolvedValueOnce({ id: 'a', permissions: [Permission.INFOSESSION_ADMIN] });
    expect(await resolveInfosessionActor('a')).toEqual({ id: 'a', isAdmin: true, isHost: false });
    vi.mocked(dbUserReadAccess).mockResolvedValueOnce({ id: 'h', permissions: [Permission.VOLUNTEER, Permission.INFOSESSION_HOST] });
    expect(await resolveInfosessionActor('h')).toEqual({ id: 'h', isAdmin: false, isHost: true });
    vi.mocked(dbUserReadAccess).mockResolvedValueOnce({ id: 'b', banned: true, permissions: [] });
    expect(await resolveInfosessionActor('b')).toEqual({ id: 'b', isAdmin: false, isHost: false });
  });

  it('lets hosts manage only the sessions they host', () => {
    const host = { id: 'h', isAdmin: false, isHost: true };
    expect(canManageInfosession(host, { host: { id: 'h' } })).toBe(true);
    expect(canManageInfosession(host, { host: { id: 'other' } })).toBe(false);
    expect(canManageInfosession({ id: 'a', isAdmin: true, isHost: false }, { host: null })).toBe(true);
  });

  it('hides the feature from members until the flag is on, never from admins', async () => {
    vi.mocked(isFeatureFlagEnabled).mockResolvedValueOnce(false);
    await expect(assertNativeInfosessionsAvailable({ id: 'm', isAdmin: false, isHost: false })).rejects.toBeInstanceOf(
      InfosessionsDisabledError,
    );
    await expect(assertNativeInfosessionsAvailable({ id: 'a', isAdmin: true, isHost: false })).resolves.toBeUndefined();
    expect(isFeatureFlagEnabled).toHaveBeenCalledTimes(1);
  });
});
