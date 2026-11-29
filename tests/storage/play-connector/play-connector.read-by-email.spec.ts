import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/storage/utils', () => ({
  getPrismaClient: vi.fn(),
}));

import { getPrismaClient } from '@/storage/utils';
import { dbPlayConnectorReadByEmail } from '@/storage/play-connector/play-connector.read-by-email';
import { playConnectorRecord } from '../../builders/play-connector.builder';

describe('dbPlayConnectorReadByEmail', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('looks up the connector by email, ignoring case', async () => {
    const row = playConnectorRecord({ email: 'member@example.com' });
    const findFirst = vi.fn().mockResolvedValueOnce(row);
    vi.mocked(getPrismaClient).mockReturnValue({ playConnector: { findFirst } } as never);

    await expect(dbPlayConnectorReadByEmail(' Member@Example.com ')).resolves.toBe(row);
    expect(findFirst).toHaveBeenCalledWith({
      where: { email: { equals: 'Member@Example.com', mode: 'insensitive' } },
      orderBy: { updatedAt: 'desc' },
    });
  });

  it('returns null when no connector uses the email', async () => {
    const findFirst = vi.fn().mockResolvedValueOnce(null);
    vi.mocked(getPrismaClient).mockReturnValue({ playConnector: { findFirst } } as never);

    await expect(dbPlayConnectorReadByEmail('nobody@example.com')).resolves.toBeNull();
  });
});
