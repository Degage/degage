import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/actions/play-connector/assert-play-user-matches-pc-id', () => ({
  playUserMatchesPcId: vi.fn().mockResolvedValue(true),
}));

vi.mock('better-auth/api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('better-auth/api')>()),
  createAuthMiddleware: (handler: unknown) => handler,
}));

vi.mock('better-auth/cookies', () => ({
  setSessionCookie: vi.fn(),
}));

vi.mock('@/auth-plugins/session-created', () => ({
  trackUserLoggedIn: vi.fn(),
  setLocaleCookie: vi.fn(),
}));

vi.mock('@/actions/play-connector/resolve-sign-in-fallback', () => ({
  resolvePlaySignInFallback: vi.fn(),
}));

vi.mock('@/actions/play-connector/store-credentials', () => ({
  storePlayConnectorCredentials: vi.fn(),
}));

vi.mock('@/actions/play-connector/validate-credentials', () => ({
  validatePlayCredentials: vi.fn(),
}));

vi.mock('@/storage/play-connector/play-connector.read-by-email', () => ({
  dbPlayConnectorReadByEmail: vi.fn(),
}));

vi.mock('@/storage/play-connector/play-connector.read', () => ({
  dbPlayConnectorReadByUserId: vi.fn(),
}));

vi.mock('@/storage/user/user.read', () => ({
  dbUserReadIdByEmail: vi.fn(),
}));

import { playUserMatchesPcId } from '@/actions/play-connector/assert-play-user-matches-pc-id';
import { APIError } from 'better-auth/api';
import { setSessionCookie } from 'better-auth/cookies';

import { resolvePlaySignInFallback } from '@/actions/play-connector/resolve-sign-in-fallback';
import { storePlayConnectorCredentials } from '@/actions/play-connector/store-credentials';
import { validatePlayCredentials } from '@/actions/play-connector/validate-credentials';
import { PLAY_EMAIL_ALREADY_LINKED, playConnectorAuth } from '@/auth-plugins/play-connector.plugin';
import { trackUserLoggedIn } from '@/auth-plugins/session-created';
import { dbPlayConnectorReadByEmail } from '@/storage/play-connector/play-connector.read-by-email';
import { dbPlayConnectorReadByUserId } from '@/storage/play-connector/play-connector.read';
import { dbUserReadIdByEmail } from '@/storage/user/user.read';
import { playConnectorRecord } from '../builders/play-connector.builder';

type Handler = (ctx: unknown) => Promise<unknown>;

const plugin = playConnectorAuth();
const signUpHook = plugin.hooks.before[0];
const signInHook = plugin.hooks.after[0];
const signUp = signUpHook.handler as unknown as Handler;
const signIn = signInHook.handler as unknown as Handler;

const login = { cookieHeader: 'PLAY_SESSION=abc', expiresAt: null };

const dbUser = (overrides: Record<string, unknown> = {}) => ({
  id: 'user-1',
  email: 'member@example.com',
  name: 'Jan Peeters',
  image: null,
  emailVerified: true,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
  ...overrides,
});

const createContext = (path: string, body: Record<string, unknown>, returned?: unknown) => {
  const internalAdapter = {
    findUserById: vi.fn().mockResolvedValue(dbUser()),
    updateUser: vi.fn(),
    createUser: vi.fn().mockResolvedValue(dbUser({ id: 'new-user' })),
    linkAccount: vi.fn(),
    updatePassword: vi.fn(),
    createSession: vi.fn().mockResolvedValue({ token: 'session-token' }),
  };
  return {
    path,
    body,
    json: (value: unknown) => value,
    setCookie: vi.fn(),
    context: {
      returned,
      internalAdapter,
      password: { hash: vi.fn().mockResolvedValue('hashed'), config: { minPasswordLength: 8 } },
    },
  };
};

const invalidCredentialsError = () =>
  APIError.from('UNAUTHORIZED', { code: 'INVALID_EMAIL_OR_PASSWORD', message: 'Invalid email or password' });

describe('playConnectorAuth plugin', () => {
  beforeEach(() => {
    vi.mocked(dbPlayConnectorReadByUserId).mockResolvedValue(null);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('matches only the email sign-in and sign-up routes', () => {
    expect(signUpHook.matcher({ path: '/sign-up/email' } as never)).toBe(true);
    expect(signUpHook.matcher({ path: '/sign-in/email' } as never)).toBe(false);
    expect(signInHook.matcher({ path: '/sign-in/email' } as never)).toBe(true);
    expect(signInHook.matcher({ path: '/sign-in/social' } as never)).toBe(false);
  });

  describe('sign-in fallback', () => {
    const credentials = { email: 'Member@Example.com', password: 'secret' };

    it('does nothing when the local sign-in succeeded', async () => {
      const ctx = createContext('/sign-in/email', credentials, { token: 'ok' });

      await expect(signIn(ctx)).resolves.toBeUndefined();
      expect(resolvePlaySignInFallback).not.toHaveBeenCalled();
    });

    it('does nothing for unrelated errors', async () => {
      const ctx = createContext('/sign-in/email', credentials, APIError.from('FORBIDDEN', { code: 'BANNED_USER', message: 'Banned' }));

      await expect(signIn(ctx)).resolves.toBeUndefined();
      expect(resolvePlaySignInFallback).not.toHaveBeenCalled();
    });

    it('keeps the original error when Play rejects the credentials', async () => {
      vi.mocked(resolvePlaySignInFallback).mockResolvedValueOnce(null);
      const ctx = createContext('/sign-in/email', credentials, invalidCredentialsError());

      await expect(signIn(ctx)).resolves.toBeUndefined();
      expect(resolvePlaySignInFallback).toHaveBeenCalledWith('member@example.com', 'secret');
      expect(ctx.context.internalAdapter.createSession).not.toHaveBeenCalled();
    });

    it('keeps the original error when the Play check throws', async () => {
      vi.mocked(resolvePlaySignInFallback).mockRejectedValueOnce(new Error('boom'));
      const ctx = createContext('/sign-in/email', credentials, invalidCredentialsError());

      await expect(signIn(ctx)).resolves.toBeUndefined();
    });

    it('signs in the owner of the linked Play account with a 200 response', async () => {
      vi.mocked(resolvePlaySignInFallback).mockResolvedValueOnce({ kind: 'existing', userId: 'user-1', login });
      const ctx = createContext('/sign-in/email', credentials, invalidCredentialsError());

      const response = (await signIn(ctx)) as Response;

      expect(response.status).toBe(200);
      expect(await response.json()).toMatchObject({ redirect: false, token: 'session-token', user: { id: 'user-1' } });
      expect(storePlayConnectorCredentials).toHaveBeenCalledWith('user-1', { email: 'member@example.com', password: 'secret' }, login);
      expect(ctx.context.internalAdapter.updatePassword).not.toHaveBeenCalled();
      expect(setSessionCookie).toHaveBeenCalled();
      expect(trackUserLoggedIn).toHaveBeenCalledWith('/sign-in/email', 'user-1', 'play_fallback');
    });

    it('links Play and verifies the email of an existing user', async () => {
      vi.mocked(resolvePlaySignInFallback).mockResolvedValueOnce({ kind: 'link', userId: 'user-1', login });
      const ctx = createContext('/sign-in/email', credentials, invalidCredentialsError());
      ctx.context.internalAdapter.findUserById.mockResolvedValueOnce(dbUser({ emailVerified: false }));

      await signIn(ctx);

      expect(storePlayConnectorCredentials).toHaveBeenCalledWith('user-1', expect.anything(), login);
      expect(ctx.context.internalAdapter.updatePassword).toHaveBeenCalledWith('user-1', 'hashed');
      expect(ctx.context.internalAdapter.updateUser).toHaveBeenCalledWith('user-1', { emailVerified: true });
    });

    it('does not overwrite a link to another Play account', async () => {
      vi.mocked(resolvePlaySignInFallback).mockResolvedValueOnce({ kind: 'verify', userId: 'user-1', login });
      vi.mocked(dbPlayConnectorReadByUserId).mockResolvedValueOnce(playConnectorRecord({ email: 'other@example.com' }));
      const ctx = createContext('/sign-in/email', credentials, invalidCredentialsError());

      await signIn(ctx);

      expect(storePlayConnectorCredentials).not.toHaveBeenCalled();
      expect(ctx.context.internalAdapter.createSession).toHaveBeenCalledWith('user-1', false);
    });

    it('creates a verified user with a local password and a Play link', async () => {
      vi.mocked(resolvePlaySignInFallback).mockResolvedValueOnce({ kind: 'create', name: 'Jan Peeters', login });
      const ctx = createContext('/sign-in/email', credentials, invalidCredentialsError());
      ctx.context.internalAdapter.findUserById.mockResolvedValue(dbUser({ id: 'new-user' }));

      const response = (await signIn(ctx)) as Response;

      expect(ctx.context.internalAdapter.createUser).toHaveBeenCalledWith(
        { email: 'member@example.com', name: 'Jan Peeters', emailVerified: true },
        { method: 'email-password' },
      );
      expect(ctx.context.internalAdapter.linkAccount).toHaveBeenCalledWith({
        userId: 'new-user',
        providerId: 'credential',
        accountId: 'new-user',
        password: 'hashed',
      });
      expect(storePlayConnectorCredentials).toHaveBeenCalledWith('new-user', expect.anything(), login);
      expect(await response.json()).toMatchObject({ user: { id: 'new-user' } });
    });

    it('finishes as a link when a concurrent request created the user first', async () => {
      vi.mocked(resolvePlaySignInFallback).mockResolvedValueOnce({ kind: 'create', name: 'Jan Peeters', login });
      vi.mocked(dbUserReadIdByEmail).mockResolvedValueOnce('user-1');
      const ctx = createContext('/sign-in/email', credentials, invalidCredentialsError());
      ctx.context.internalAdapter.createUser.mockRejectedValueOnce(new Error('unique constraint'));

      await signIn(ctx);

      expect(ctx.context.internalAdapter.linkAccount).not.toHaveBeenCalled();
      expect(storePlayConnectorCredentials).toHaveBeenCalledWith('user-1', expect.anything(), login);
      expect(ctx.context.internalAdapter.createSession).toHaveBeenCalledWith('user-1', false);
    });
  });

  describe('sign-up', () => {
    const body = { email: 'member@example.com', password: 'secret123', name: 'Jan' };

    it('blocks sign-up with an email already linked as a Play account', async () => {
      vi.mocked(dbPlayConnectorReadByEmail).mockResolvedValueOnce(playConnectorRecord({}));
      const ctx = createContext('/sign-up/email', body);

      await expect(signUp(ctx)).rejects.toMatchObject({ body: { code: PLAY_EMAIL_ALREADY_LINKED } });
      expect(validatePlayCredentials).not.toHaveBeenCalled();
    });

    it('continues the normal sign-up when Play rejects the credentials', async () => {
      vi.mocked(dbPlayConnectorReadByEmail).mockResolvedValueOnce(null);
      vi.mocked(validatePlayCredentials).mockResolvedValueOnce(null);
      const ctx = createContext('/sign-up/email', body);

      await expect(signUp(ctx)).resolves.toBeUndefined();
      expect(ctx.context.internalAdapter.createUser).not.toHaveBeenCalled();
    });

    it('leaves short passwords to the normal sign-up validation', async () => {
      const ctx = createContext('/sign-up/email', { ...body, password: 'short' });

      await expect(signUp(ctx)).resolves.toBeUndefined();
      expect(dbPlayConnectorReadByEmail).not.toHaveBeenCalled();
    });

    it('creates a verified, linked and signed-in user when Play accepts the credentials', async () => {
      vi.mocked(dbPlayConnectorReadByEmail).mockResolvedValueOnce(null);
      vi.mocked(validatePlayCredentials).mockResolvedValueOnce(login);
      vi.mocked(dbUserReadIdByEmail).mockResolvedValueOnce(null);
      const ctx = createContext('/sign-up/email', body);
      ctx.context.internalAdapter.findUserById.mockResolvedValue(dbUser({ id: 'new-user', name: 'Jan' }));

      const result = await signUp(ctx);

      expect(ctx.context.internalAdapter.createUser).toHaveBeenCalledWith(
        { email: 'member@example.com', name: 'Jan', emailVerified: true },
        { method: 'email-password' },
      );
      expect(storePlayConnectorCredentials).toHaveBeenCalledWith('new-user', { email: 'member@example.com', password: 'secret123' }, login);
      expect(result).toMatchObject({ token: 'session-token', user: { id: 'new-user' } });
      expect(trackUserLoggedIn).toHaveBeenCalledWith('/sign-up/email', 'new-user', 'play_signup');
    });

    it('signs in and links an existing user with that email', async () => {
      vi.mocked(dbPlayConnectorReadByEmail).mockResolvedValueOnce(null);
      vi.mocked(validatePlayCredentials).mockResolvedValueOnce(login);
      vi.mocked(dbUserReadIdByEmail).mockResolvedValueOnce('user-1');
      const ctx = createContext('/sign-up/email', body);

      const result = await signUp(ctx);

      expect(ctx.context.internalAdapter.createUser).not.toHaveBeenCalled();
      expect(storePlayConnectorCredentials).toHaveBeenCalledWith('user-1', expect.anything(), login);
      expect(result).toMatchObject({ token: 'session-token', user: { id: 'user-1' } });
    });

    it('does not create a user for a Play account another user owns', async () => {
      vi.mocked(dbPlayConnectorReadByEmail).mockResolvedValueOnce(null);
      vi.mocked(validatePlayCredentials).mockResolvedValueOnce(login);
      vi.mocked(dbUserReadIdByEmail).mockResolvedValueOnce(null);
      vi.mocked(playUserMatchesPcId).mockResolvedValueOnce(false);
      const ctx = createContext('/sign-up/email', body);

      await expect(signUp(ctx)).resolves.toBeUndefined();
      expect(playUserMatchesPcId).toHaveBeenCalledWith(null, 'PLAY_SESSION=abc');
      expect(ctx.context.internalAdapter.createUser).not.toHaveBeenCalled();
    });

    it('leaves the sign-up to the normal flow when the Play id check fails', async () => {
      vi.mocked(dbPlayConnectorReadByEmail).mockResolvedValueOnce(null);
      vi.mocked(validatePlayCredentials).mockResolvedValueOnce(login);
      vi.mocked(dbUserReadIdByEmail).mockResolvedValueOnce(null);
      vi.mocked(playUserMatchesPcId).mockRejectedValueOnce(new Error('Degapp down'));
      const ctx = createContext('/sign-up/email', body);

      await expect(signUp(ctx)).resolves.toBeUndefined();
      expect(ctx.context.internalAdapter.createUser).not.toHaveBeenCalled();
    });

    it('leaves the sign-up to the normal flow when the Play account does not match the user pcId', async () => {
      vi.mocked(dbPlayConnectorReadByEmail).mockResolvedValueOnce(null);
      vi.mocked(validatePlayCredentials).mockResolvedValueOnce(login);
      vi.mocked(dbUserReadIdByEmail).mockResolvedValueOnce('user-1');
      vi.mocked(playUserMatchesPcId).mockResolvedValueOnce(false);
      const ctx = createContext('/sign-up/email', body);

      await expect(signUp(ctx)).resolves.toBeUndefined();
      expect(playUserMatchesPcId).toHaveBeenCalledWith('user-1', 'PLAY_SESSION=abc');
      expect(storePlayConnectorCredentials).not.toHaveBeenCalled();
      expect(ctx.context.internalAdapter.createSession).not.toHaveBeenCalled();
    });
  });
});
