import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/storage/utils', () => ({
  getPrismaClient: vi.fn(),
}));

import { getPrismaClient } from '@/storage/utils';
import { dbPlayConnectorUpsert } from '@/storage/play-connector/play-connector.upsert';

describe('dbPlayConnectorUpsert', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('stores the Play email in lowercase', async () => {
    const upsert = vi.fn().mockResolvedValueOnce({});
    vi.mocked(getPrismaClient).mockReturnValue({ playConnector: { upsert } } as never);

    await dbPlayConnectorUpsert({
      userId: 'user-1',
      email: ' Member@Example.com',
      encryptedPassword: 'pw',
      encryptedSessionCookie: 'cookie',
      sessionExpiresAt: null,
    });

    const call = upsert.mock.calls[0][0];
    expect(call.create.email).toBe('member@example.com');
    expect(call.update.email).toBe('member@example.com');
  });
});
