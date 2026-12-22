import { afterEach, describe, expect, it, vi } from 'vitest';

const loadConfig = async () => {
  vi.resetModules();
  return import('@/play-connector/config');
};

describe('getPlayConnectorBaseUrl', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('prefers PLAY_CONNECTOR_BASE_URL', async () => {
    vi.stubEnv('PLAY_CONNECTOR_BASE_URL', 'http://127.0.0.1:3199');
    vi.stubEnv('NEXT_PUBLIC_LEGACY_BASE_URL', 'https://staging.degapp.be');
    const { getPlayConnectorBaseUrl } = await loadConfig();
    expect(getPlayConnectorBaseUrl()).toBe('http://127.0.0.1:3199');
  });

  it('falls back to the legacy base url', async () => {
    vi.stubEnv('PLAY_CONNECTOR_BASE_URL', '');
    vi.stubEnv('NEXT_PUBLIC_LEGACY_BASE_URL', 'https://staging.degapp.be');
    const { getPlayConnectorBaseUrl } = await loadConfig();
    expect(getPlayConnectorBaseUrl()).toBe('https://staging.degapp.be');
  });

  it('defaults to https://degapp.be', async () => {
    vi.stubEnv('PLAY_CONNECTOR_BASE_URL', '');
    vi.stubEnv('NEXT_PUBLIC_LEGACY_BASE_URL', '');
    const { getPlayConnectorBaseUrl } = await loadConfig();
    expect(getPlayConnectorBaseUrl()).toBe('https://degapp.be');
  });
});
