import type { BetterAuthPlugin, User } from 'better-auth';
import { APIError, createAuthMiddleware, isAPIError } from 'better-auth/api';
import { setSessionCookie } from 'better-auth/cookies';

import { logger } from '@/lib/logger';
import { type Credentials, credentialsSchema } from '@/domain/credentials.model';
import { playUserMatchesPcId } from '@/actions/play-connector/assert-play-user-matches-pc-id';
import { type PlaySignInFallback, resolvePlaySignInFallback } from '@/actions/play-connector/resolve-sign-in-fallback';
import { storePlayConnectorCredentials } from '@/actions/play-connector/store-credentials';
import { validatePlayCredentials } from '@/actions/play-connector/validate-credentials';
import type { PlayLoginResult } from '@/play-connector/login';
import { dbPlayConnectorReadByEmail } from '@/storage/play-connector/play-connector.read-by-email';
import { dbPlayConnectorReadByUserId } from '@/storage/play-connector/play-connector.read';
import { dbUserReadIdByEmail } from '@/storage/user/user.read';
import { type AuthEndpointContext, type LoginSource, setLocaleCookie, trackUserLoggedIn } from './session-created';

export const PLAY_EMAIL_ALREADY_LINKED = 'PLAY_EMAIL_ALREADY_LINKED';

const SIGN_IN_FALLBACK_ERROR_CODES = new Set(['INVALID_EMAIL_OR_PASSWORD', 'EMAIL_NOT_VERIFIED']);

const readCredentials = (body: unknown): Credentials | null => {
  const parsed = credentialsSchema.safeParse(body);
  return parsed.success ? { email: parsed.data.email.trim().toLowerCase(), password: parsed.data.password } : null;
};

const readRememberMe = (body: unknown): boolean => (body as { rememberMe?: unknown } | undefined)?.rememberMe !== false;

const readName = (body: unknown): string => {
  const name = (body as { name?: unknown } | undefined)?.name;
  return typeof name === 'string' ? name.trim() : '';
};

// An unverified account was never proven to own this email, so its password must not survive Degapp verification.
const claimUnverifiedAccount = async (ctx: AuthEndpointContext, userId: string, password: string): Promise<void> => {
  const user = await ctx.context.internalAdapter.findUserById(userId);
  if (!user || user.emailVerified) return;

  const hash = await ctx.context.password.hash(password);
  await ctx.context.internalAdapter.updatePassword(userId, hash);
  await ctx.context.internalAdapter.updateUser(userId, { emailVerified: true });
};

const linkExistingUser = async (
  ctx: AuthEndpointContext,
  userId: string,
  credentials: Credentials,
  login: PlayLoginResult,
): Promise<string> => {
  if (!(await dbPlayConnectorReadByUserId(userId))) {
    await storePlayConnectorCredentials(userId, credentials, login);
  }
  await claimUnverifiedAccount(ctx, userId, credentials.password);
  return userId;
};

const createVerifiedUser = async (
  ctx: AuthEndpointContext,
  name: string,
  credentials: Credentials,
  login: PlayLoginResult,
): Promise<string> => {
  const hash = await ctx.context.password.hash(credentials.password);
  let user: User | null;
  try {
    user = await ctx.context.internalAdapter.createUser({ email: credentials.email, name, emailVerified: true }, { method: 'email-password' });
  } catch (error) {
    const concurrentUserId = await dbUserReadIdByEmail(credentials.email);
    if (!concurrentUserId) throw error;
    return linkExistingUser(ctx, concurrentUserId, credentials, login);
  }
  if (!user) throw APIError.from('UNPROCESSABLE_ENTITY', { code: 'FAILED_TO_CREATE_USER', message: 'Failed to create user' });

  await ctx.context.internalAdapter.linkAccount({
    userId: user.id,
    providerId: 'credential',
    accountId: user.id,
    password: hash,
  });
  await storePlayConnectorCredentials(user.id, credentials, login);
  return user.id;
};

const applySignInFallback = async (ctx: AuthEndpointContext, fallback: PlaySignInFallback, credentials: Credentials): Promise<string> => {
  switch (fallback.kind) {
    case 'existing':
      await storePlayConnectorCredentials(fallback.userId, credentials, fallback.login);
      await claimUnverifiedAccount(ctx, fallback.userId, credentials.password);
      return fallback.userId;
    case 'link':
    case 'verify':
      return linkExistingUser(ctx, fallback.userId, credentials, fallback.login);
    case 'create':
      return createVerifiedUser(ctx, fallback.name, credentials, fallback.login);
  }
};

const startSession = async (ctx: AuthEndpointContext, userId: string, rememberMe: boolean, source: LoginSource) => {
  const user = await ctx.context.internalAdapter.findUserById(userId);
  if (!user) throw APIError.from('UNAUTHORIZED', { code: 'FAILED_TO_CREATE_SESSION', message: 'Failed to create session' });

  const session = await ctx.context.internalAdapter.createSession(user.id, !rememberMe);
  if (!session) throw APIError.from('UNAUTHORIZED', { code: 'FAILED_TO_CREATE_SESSION', message: 'Failed to create session' });

  await setSessionCookie(ctx, { session, user }, !rememberMe);
  await trackUserLoggedIn(ctx.path, user.id, source);
  await setLocaleCookie(ctx, user.id);

  return {
    token: session.token,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      image: user.image ?? null,
      emailVerified: user.emailVerified,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    },
  };
};

export const playConnectorAuth = () =>
  ({
    id: 'play-connector-auth',
    hooks: {
      before: [
        {
          matcher: (ctx) => ctx.path === '/sign-up/email',
          handler: createAuthMiddleware(async (ctx) => {
            const credentials = readCredentials(ctx.body);
            if (!credentials) return;
            if (credentials.password.length < ctx.context.password.config.minPasswordLength) return;

            if (await dbPlayConnectorReadByEmail(credentials.email)) {
              throw APIError.from('BAD_REQUEST', {
                code: PLAY_EMAIL_ALREADY_LINKED,
                message: 'This email is already linked to an account',
              });
            }

            const login = await validatePlayCredentials(credentials.email, credentials.password);
            if (!login) return;

            const existingUserId = await dbUserReadIdByEmail(credentials.email);
            try {
              if (!(await playUserMatchesPcId(existingUserId, login.cookieHeader))) return;
            } catch (error) {
              logger.exception(error, { operation: 'playSignUpPcIdCheck' });
              return;
            }
            const userId = existingUserId
              ? await linkExistingUser(ctx, existingUserId, credentials, login)
              : await createVerifiedUser(ctx, readName(ctx.body) || credentials.email.split('@')[0], credentials, login);

            const result = await startSession(ctx, userId, readRememberMe(ctx.body), 'play_signup');
            return ctx.json(result);
          }),
        },
      ],
      after: [
        {
          matcher: (ctx) => ctx.path === '/sign-in/email',
          handler: createAuthMiddleware(async (ctx) => {
            const returned = ctx.context.returned;
            if (!isAPIError(returned)) return;
            const code = (returned.body as { code?: string } | undefined)?.code;
            if (!code || !SIGN_IN_FALLBACK_ERROR_CODES.has(code)) return;

            const credentials = readCredentials(ctx.body);
            if (!credentials) return;

            let fallback: PlaySignInFallback | null;
            try {
              fallback = await resolvePlaySignInFallback(credentials.email, credentials.password);
            } catch (error) {
              logger.exception(error, { operation: 'playSignInFallback' });
              return;
            }
            if (!fallback) return;

            const userId = await applySignInFallback(ctx, fallback, credentials);
            const result = await startSession(ctx, userId, readRememberMe(ctx.body), 'play_fallback');

            // The handler's error status would otherwise be kept for a plain JSON body.
            return new Response(JSON.stringify({ redirect: false, url: undefined, ...result }), {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
            });
          }),
        },
      ],
    },
  }) satisfies BetterAuthPlugin;
