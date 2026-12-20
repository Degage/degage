import { LEGACY_BASE_URL } from '@/domain/legacy-url';

const DEFAULT_PLAY_CONNECTOR_BASE_URL = LEGACY_BASE_URL;

export const getPlayConnectorBaseUrl = (): string => {
  const configured = process.env.PLAY_CONNECTOR_BASE_URL?.trim();
  return configured || DEFAULT_PLAY_CONNECTOR_BASE_URL;
};
