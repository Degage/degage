import { describe, expect, it } from 'vitest';
import { LegacyEntity, buildLegacyUrl } from '@/domain/legacy-url';

describe('buildLegacyUrl', () => {
  it('builds a district url', () => {
    expect(buildLegacyUrl(LegacyEntity.DISTRICT, 1234)).toBe('https://degapp.be/districts/1234');
  });

  it('builds a user profile url', () => {
    expect(buildLegacyUrl(LegacyEntity.USER, 1234)).toBe('https://degapp.be/profile/byid?userId=1234');
  });
});
