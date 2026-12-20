export const LEGACY_BASE_URL = 'https://degapp.be';

export enum LegacyEntity {
  DISTRICT = 'district',
  USER = 'user',
}

const legacyPaths: Record<LegacyEntity, (pcId: number) => string> = {
  [LegacyEntity.DISTRICT]: (pcId) => `/districts/${pcId}`,
  [LegacyEntity.USER]: (pcId) => `/profile/byid?userId=${pcId}`,
};

export const buildLegacyUrl = (entity: LegacyEntity, pcId: number): string => `${LEGACY_BASE_URL}${legacyPaths[entity](pcId)}`;
