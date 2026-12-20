import { afterEach, describe, expect, it, vi } from 'vitest';

const loadLegacyUrl = async () => {
  vi.resetModules();
  return import('@/domain/legacy-url');
};

describe('buildLegacyUrl', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('builds a district url', async () => {
    vi.stubEnv('NEXT_PUBLIC_LEGACY_BASE_URL', '');
    const { LegacyEntity, buildLegacyUrl } = await loadLegacyUrl();
    expect(buildLegacyUrl(LegacyEntity.DISTRICT, 1234)).toBe('https://degapp.be/districts/1234');
  });

  it('builds a user profile url', async () => {
    vi.stubEnv('NEXT_PUBLIC_LEGACY_BASE_URL', '');
    const { LegacyEntity, buildLegacyUrl } = await loadLegacyUrl();
    expect(buildLegacyUrl(LegacyEntity.USER, 1234)).toBe('https://degapp.be/profile/byid?userId=1234');
  });

  it('uses NEXT_PUBLIC_LEGACY_BASE_URL without a trailing slash', async () => {
    vi.stubEnv('NEXT_PUBLIC_LEGACY_BASE_URL', 'https://staging.degapp.be/');
    const { LegacyEntity, buildLegacyUrl } = await loadLegacyUrl();
    expect(buildLegacyUrl(LegacyEntity.DISTRICT, 7)).toBe('https://staging.degapp.be/districts/7');
  });
});
