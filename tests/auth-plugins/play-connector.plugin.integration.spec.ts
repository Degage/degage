// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/actions/play-connector/assert-play-user-matches-pc-id', () => ({
  playUserMatchesPcId: vi.fn().mockResolvedValue(true),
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
  dbPlayConnectorReadByEmail: vi.fn().mockResolvedValue(null),
}));

vi.mock('@/storage/play-connector/play-connector.read', () => ({
  dbPlayConnectorReadByUserId: vi.fn().mockResolvedValue(null),
}));

vi.mock('@/storage/user/user.read', () => ({
  dbUserReadIdByEmail: vi.fn().mockResolvedValue(null),
}));

import { betterAuth } from 'better-auth';
import { memoryAdapter } from 'better-auth/adapters/memory';

import { resolvePlaySignInFallback } from '@/actions/play-connector/resolve-sign-in-fallback';
import { validatePlayCredentials } from '@/actions/play-connector/validate-credentials';
import { playConnectorAuth } from '@/auth-plugins/play-connector.plugin';

const BASE_URL = 'http://localhost:3000';
const login = { cookieHeader: 'PLAY_SESSION=abc', expiresAt: null };

const createAuth = () => {
  const sendVerificationEmail = vi.fn();
  const db: Record<string, unknown[]> = { user: [], session: [], account: [], verification: [] };
  const auth = betterAuth({
    baseURL: BASE_URL,
    secret: 'test-secret-test-secret-test-secret-123',
    database: memoryAdapter(db),
    rateLimit: { enabled: false },
    emailAndPassword: { enabled: true, requireEmailVerification: true },
    emailVerification: { sendOnSignUp: true, sendOnSignIn: true, sendVerificationEmail },
    plugins: [playConnectorAuth()],
  });
  return { auth, db, sendVerificationEmail };
};

const post = (path: string, body: unknown) =>
  new Request(`${BASE_URL}/api/auth${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: BASE_URL },
    body: JSON.stringify(body),
  });

describe('playConnectorAuth with a real better-auth instance', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('turns a failed email sign-in into a session when Play accepts the credentials', async () => {
    const { auth, db } = createAuth();
    vi.mocked(resolvePlaySignInFallback).mockResolvedValueOnce({ kind: 'create', name: 'Jan Peeters', login });

    const response = await auth.handler(post('/sign-in/email', { email: 'member@example.com', password: 'secret' }));

    expect(response.status).toBe(200);
    expect(response.headers.get('set-cookie')).toContain('better-auth.session_token');
    expect(await response.json()).toMatchObject({ token: expect.any(String), user: { email: 'member@example.com', emailVerified: true } });
    expect(db.user).toHaveLength(1);
    expect(db.account).toMatchObject([{ providerId: 'credential' }]);
  });

  it('keeps the 401 when Play rejects the credentials', async () => {
    const { auth } = createAuth();
    vi.mocked(resolvePlaySignInFallback).mockResolvedValueOnce(null);

    const response = await auth.handler(post('/sign-in/email', { email: 'member@example.com', password: 'wrong' }));

    expect(response.status).toBe(401);
    expect(response.headers.get('set-cookie')).toBeNull();
  });

  it('signs up a Play member without a verification email', async () => {
    const { auth, sendVerificationEmail } = createAuth();
    vi.mocked(validatePlayCredentials).mockResolvedValueOnce(login);

    const response = await auth.handler(post('/sign-up/email', { email: 'member@example.com', password: 'secret123', name: 'Jan' }));

    expect(response.status).toBe(200);
    expect(response.headers.get('set-cookie')).toContain('better-auth.session_token');
    expect(await response.json()).toMatchObject({ token: expect.any(String) });
    expect(sendVerificationEmail).not.toHaveBeenCalled();

    const signIn = await auth.handler(post('/sign-in/email', { email: 'member@example.com', password: 'secret123' }));
    expect(signIn.status).toBe(200);
    expect(resolvePlaySignInFallback).not.toHaveBeenCalled();
  });

  it('runs the normal sign-up with a verification email when Play rejects the credentials', async () => {
    const { auth, sendVerificationEmail } = createAuth();
    vi.mocked(validatePlayCredentials).mockResolvedValueOnce(null);

    const response = await auth.handler(post('/sign-up/email', { email: 'member@example.com', password: 'secret123', name: 'Jan' }));

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ token: null });
    expect(sendVerificationEmail).toHaveBeenCalled();
  });
});
