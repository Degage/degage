import { betterAuth } from 'better-auth';
import { createAuthMiddleware } from 'better-auth/api';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { admin, jwt } from 'better-auth/plugins';
import { oauthProvider } from '@better-auth/oauth-provider';
import { isMcpEnabled, mcpAudience, oauthProviderScopes } from '@/mcp/config';
import { assertUserCanReceiveOAuthToken } from '@/mcp/auth-context';
import { captureImmediate } from '@/integrations/posthog';
import { AnalyticsEvent } from '@/domain/analytics-event.model';
import { playConnectorAuth } from '@/auth-plugins/play-connector.plugin';
import { setLocaleCookie, trackUserLoggedIn } from '@/auth-plugins/session-created';
import { getPrismaClient } from './storage/utils';
import { dbUserGetLocale } from './storage/user/user.read';
import { TemplatesEnum } from './domain/email-template.model';
import { sendEmailByCode } from './actions/email-template/send';

const prisma = getPrismaClient();

function isAdminDomain(email: string | null | undefined): boolean {
  if (!email) return false;
  const domain = email.split('@')[1]?.toLowerCase();
  return !!domain && (process.env.ADMIN_EMAIL_DOMAINS?.split(',') ?? []).includes(domain);
}

async function promoteVerifiedAdminDomainUser(user: { id: string; email: string; emailVerified: boolean; role?: string | null }) {
  if (!user.emailVerified || user.role === 'admin') return;
  if (!isAdminDomain(user.email)) return;
  await prisma.user.update({
    where: { id: user.id },
    data: { role: 'admin' },
  });
}

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: 'postgresql',
  }),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    sendResetPassword: async ({ user, url }, _request) => {
      const locale = await dbUserGetLocale(user.id);
      await sendEmailByCode({
        to: user.email,
        code: TemplatesEnum.ResetPasswordEmail,
        locale,
        variables: { BUTTON_URL: url },
      });
    },
  },
  emailVerification: {
    sendOnSignUp: true,
    sendOnSignIn: true,
    autoSignInAfterVerification: true,
    sendVerificationEmail: async ({ user, url }, _request) => {
      const locale = await dbUserGetLocale(user.id);
      await sendEmailByCode({
        to: user.email,
        code: TemplatesEnum.VerificationEmail,
        locale,
        variables: { BUTTON_URL: url },
      });
    },
  },
  socialProviders: {
    github:
      process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET
        ? {
            clientId: process.env.GITHUB_CLIENT_ID!,
            clientSecret: process.env.GITHUB_CLIENT_SECRET!,
          }
        : undefined,
    google:
      process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
        ? {
            clientId: process.env.GOOGLE_CLIENT_ID!,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
          }
        : undefined,
  },
  plugins: [
    admin(),
    playConnectorAuth(),
    ...(isMcpEnabled()
      ? [
          jwt(),
          oauthProvider({
            loginPage: '/app/auth/sign-in',
            consentPage: '/app/auth/consent',
            signup: { page: '/app/auth/sign-up' },
            scopes: oauthProviderScopes,
            resources: [mcpAudience()],
            allowUnauthenticatedClientRegistration: true,
            allowDynamicClientRegistration: true,
            enforcePerClientResources: false,
            clientRegistrationDefaultResources: [mcpAudience()],
            clientRegistrationAllowedResources: [mcpAudience()],
            customAccessTokenClaims: ({ user }) => ({
              role: user?.role ?? 'user',
              email_verified: user?.emailVerified ?? false,
            }),
          }),
        ]
      : []),
  ],
  databaseHooks: {
    user: {
      create: {
        after: async (user) => {
          await captureImmediate(AnalyticsEvent.USER_SIGNED_UP, undefined, user.id);
          await promoteVerifiedAdminDomainUser(user);
        },
      },
      update: {
        after: async (user) => {
          await promoteVerifiedAdminDomainUser(user);
        },
      },
    },
  },
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (!isMcpEnabled()) return;
      if (!ctx.path.startsWith('/oauth2/token')) return;
      const session = ctx.context.session;
      if (session?.user?.id) {
        await assertUserCanReceiveOAuthToken(session.user.id);
      }
    }),
    after: createAuthMiddleware(async (ctx) => {
      const newSession = ctx.context.newSession;
      const userId = newSession?.user?.id;

      if (userId && (ctx.path.startsWith('/sign-in') || ctx.path.startsWith('/callback'))) {
        await trackUserLoggedIn(ctx.path, userId);
      }

      // Set locale cookie after successful sign-in, sign-up, or OAuth callback
      if (userId && (ctx.path.startsWith('/sign-in') || ctx.path.startsWith('/sign-up') || ctx.path.startsWith('/callback'))) {
        await setLocaleCookie(ctx, userId);
      }
    }),
  },
});
