import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/storage/utils', () => ({
  getPrismaClient: vi.fn(),
}));

vi.mock('@/storage/user/user.mappers', () => ({
  dbUserToDomain: vi.fn(),
  userWithRolesInclude: { userRoles: { include: { role: true } } },
}));

import { getPrismaClient } from '@/storage/utils';
import { dbUserToDomain, userWithRolesInclude } from '@/storage/user/user.mappers';
import { dbUserRead, dbUserReadEmailAndLocale, dbUserReadIdByEmail, dbUserReadPcId } from '@/storage/user/user.read';
import { user } from '../../builders/user.builder';

describe('dbUserReadIdByEmail', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('returns the id for the lowercased email', async () => {
    const findUnique = vi.fn().mockResolvedValueOnce({ id: 'user-1' });
    vi.mocked(getPrismaClient).mockReturnValue({ user: { findUnique } } as never);

    await expect(dbUserReadIdByEmail(' Owner@Example.com ')).resolves.toBe('user-1');
    expect(findUnique).toHaveBeenCalledWith({ where: { email: 'owner@example.com' }, select: { id: true } });
  });

  it('returns null when no user has the email', async () => {
    const findUnique = vi.fn().mockResolvedValueOnce(null);
    vi.mocked(getPrismaClient).mockReturnValue({ user: { findUnique } } as never);

    await expect(dbUserReadIdByEmail('nobody@example.com')).resolves.toBeNull();
  });
});

describe('dbUserReadEmailAndLocale', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('returns email and locale for the user', async () => {
    const findUnique = vi.fn().mockResolvedValueOnce({
      email: 'owner@example.com',
      locale: 'nl',
    });
    vi.mocked(getPrismaClient).mockReturnValue({ user: { findUnique } } as never);

    await expect(dbUserReadEmailAndLocale('user-1')).resolves.toEqual({
      email: 'owner@example.com',
      locale: 'nl',
    });
    expect(findUnique).toHaveBeenCalledWith({
      where: { id: 'user-1' },
      select: { email: true, locale: true },
    });
  });

  it('returns null when the user does not exist', async () => {
    const findUnique = vi.fn().mockResolvedValueOnce(null);
    vi.mocked(getPrismaClient).mockReturnValue({ user: { findUnique } } as never);

    await expect(dbUserReadEmailAndLocale('missing')).resolves.toBeNull();
  });
});

describe('dbUserRead', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('returns the mapped user', async () => {
    const dbUser = { id: 'user-1', name: 'Jane' };
    const domainUser = user({ id: 'user-1', name: 'Jane' });
    const findUniqueOrThrow = vi.fn().mockResolvedValueOnce(dbUser);
    vi.mocked(getPrismaClient).mockReturnValue({ user: { findUniqueOrThrow } } as never);
    vi.mocked(dbUserToDomain).mockReturnValueOnce(domainUser);

    await expect(dbUserRead('user-1')).resolves.toEqual(domainUser);
    expect(findUniqueOrThrow).toHaveBeenCalledWith({ where: { id: 'user-1' }, include: userWithRolesInclude });
    expect(dbUserToDomain).toHaveBeenCalledWith(dbUser);
  });
});

describe('dbUserReadPcId', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('returns the stored pcId', async () => {
    const findUnique = vi.fn().mockResolvedValueOnce({ pcId: 42 });
    vi.mocked(getPrismaClient).mockReturnValue({ user: { findUnique } } as never);

    await expect(dbUserReadPcId('user-1')).resolves.toBe(42);
    expect(findUnique).toHaveBeenCalledWith({ where: { id: 'user-1' }, select: { pcId: true } });
  });

  it('returns null when the user has no pcId', async () => {
    const findUnique = vi.fn().mockResolvedValueOnce({ pcId: null });
    vi.mocked(getPrismaClient).mockReturnValue({ user: { findUnique } } as never);

    await expect(dbUserReadPcId('user-1')).resolves.toBeNull();
  });
});
