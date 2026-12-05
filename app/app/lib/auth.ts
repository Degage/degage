/***
 * Client-side Better Auth client for session hooks and sign-in/sign-up flows.
 */
import { createAuthClient } from 'better-auth/react';
import { adminClient, customSessionClient } from 'better-auth/client/plugins';
import { oauthProviderClient } from '@better-auth/oauth-provider/client';
import type { auth } from '@/auth';

export const authClient = createAuthClient({
  plugins: [adminClient(), customSessionClient<typeof auth>(), oauthProviderClient()],
});
