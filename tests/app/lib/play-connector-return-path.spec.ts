import { describe, expect, it } from 'vitest';

import { playConnectorReturnPath } from '@/app/lib/play-connector-return-path';

describe('playConnectorReturnPath', () => {
  it('allows the car-sharing page and the dashboard', () => {
    expect(playConnectorReturnPath('/app/car-sharing')).toBe('/app/car-sharing');
    expect(playConnectorReturnPath('/app/dashboard')).toBe('/app/dashboard');
  });

  it('rejects every other value', () => {
    expect(playConnectorReturnPath(null)).toBeNull();
    expect(playConnectorReturnPath('')).toBeNull();
    expect(playConnectorReturnPath('/app')).toBeNull();
    expect(playConnectorReturnPath('/app/car-sharing/extra')).toBeNull();
    expect(playConnectorReturnPath('//evil.example')).toBeNull();
    expect(playConnectorReturnPath('https://evil.example')).toBeNull();
    expect(playConnectorReturnPath('/app/car-sharing?next=https://evil.example')).toBeNull();
  });
});
