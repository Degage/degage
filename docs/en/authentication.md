---
title: Authentication
roles:
  - technical
---

# Authentication

Authentication uses [better-auth](https://www.better-auth.com/) on the server. Sign-in, sign-up, password reset, and account settings UI live in
`app/app/components/auth/` and `app/app/components/account/`, wrapped in the public shell (`PublicShell`).

## Environment Variables

| Variable                                   | Description                                                                                                                                                        |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `RESEND_API_KEY`                           | API key for [Resend](https://resend.com) used to send verification and password-reset emails. If unset, those emails are not sent (e.g. local dev).                |
| `RESEND_FROM`                              | Sender address for transactional emails. Default: `Neurotic <onboarding@resend.dev>`. Use your verified domain in production, e.g. `App <noreply@yourdomain.com>`. |
| `NEXT_PUBLIC_BETTER_AUTH_SOCIAL_PROVIDERS` | Comma-separated OAuth providers shown on auth screens (e.g. `github,google`).                                                                                      |
| `GITHUB_CLIENT_ID`                         | GitHub OAuth app client ID. Required to enable GitHub sign-in.                                                                                                     |
| `GITHUB_CLIENT_SECRET`                     | GitHub OAuth app client secret. Required to enable GitHub sign-in.                                                                                                 |
| `GOOGLE_CLIENT_ID`                         | Google OAuth client ID. Required to enable Google sign-in.                                                                                                         |
| `GOOGLE_CLIENT_SECRET`                     | Google OAuth client secret. Required to enable Google sign-in.                                                                                                     |
| `NEXT_PUBLIC_AUTH_MAGIC_LINK`              | When `true`, shows magic-link route and sign-in link (requires Better Auth magic-link plugin + Resend templates — Phase 2).                                        |
| `NEXT_PUBLIC_AUTH_EMAIL_OTP`               | When `true`, shows email-OTP route and sign-in link (requires Better Auth email-OTP plugin + Resend templates — Phase 2).                                          |
| `MCP_ENABLED`                              | When `true`, enables the OAuth 2.1 Provider plugin and `/mcp/*` documentation MCP endpoints. Default: `false`. See [MCP endpoints](mcp.md).                        |

## Email verification and password reset

Verification and password-reset emails are sent via [Resend](https://resend.com). Configure `RESEND_API_KEY` (and optionally `RESEND_FROM` for a
custom sender).

Copy is edited in **Admin → Email templates**. Both flows share the published Resend design alias **`button-email`**. The in-app template
supplies translated variables (`SUBJECT`, `PREHEADER`, `HEADER`, `HEADING`, `BODY`, `BUTTON_TEXT`, `FALLBACK_HINT`, `FOOTER`). The send path
adds **`BUTTON_URL`** at runtime (the Better Auth link) and uses the user’s saved locale.

| In-app template code   | When used          | Runtime variable |
| ---------------------- | ------------------ | ---------------- |
| `verification-email`   | Email verification | `BUTTON_URL`     |
| `reset-password-email` | Password reset     | `BUTTON_URL`     |

Car onboarding preparation reminders use the same `button-email` design. See [Cron jobs](cron.md).

The `button-email` design must exist as a **published** Resend template (alias `button-email`). Seed the in-app rows with `pnpm db:seed`.

Resend reserves some variable names (e.g. `EMAIL`, `FIRST_NAME`); do not use those for custom placeholders.

- **Email verification**: Sent on sign-up (`sendOnSignUp`) and on sign-in when the user is not yet verified (`sendOnSignIn`). Login with
  email/password requires a verified email (`requireEmailVerification`). After the user clicks the verification link, they are signed in
  automatically (`autoSignInAfterVerification`).
- **Password reset**: Triggered from the forgot-password flow; the user receives a localized templated email with a link to set a new password.

## Play (Degapp) credentials

Degapp members can use their Degapp email and password here. The `playConnectorAuth` plugin (`app/auth-plugins/play-connector.plugin.ts`) adds
two hooks:

- **Sign-in fallback** (after `/sign-in/email`): when the local check fails with `INVALID_EMAIL_OR_PASSWORD` or `EMAIL_NOT_VERIFIED`, the
  credentials are checked against Play. If they are valid, the user is signed in. Depending on what exists, the plugin signs in the user that
  owns the linked Play account, links Play to the user with that email, or creates a new user. New users are verified immediately, get the same
  password as their local password, and receive no email. See [Play connector](play-connector.md#sign-in-and-sign-up-with-play-credentials).
- **Sign-up** (before `/sign-up/email`): sign-up is blocked with `PLAY_EMAIL_ALREADY_LINKED` when the email is already linked as a Play account.
  When the credentials are valid on Play, the account is created verified, linked to Play and signed in, and no verification email is sent.
  Otherwise the normal sign-up with email verification runs.

Notes:

- Every failed email/password sign-in also calls Play. Rely on better-auth rate limiting for `/sign-in/*` and `/sign-up/*`.
- After a Play password change, the fallback updates the stored Play password. A verified account keeps its local password, so the old local
  password keeps working. An account that was never verified gets its local password replaced with the Play password, so a password set during
  an unconfirmed sign-up cannot be used afterwards.
- Users created by the fallback with a Play password shorter than 8 characters must pick a longer one when they change it.

## Plugins

- **Admin** — Role-based access control and user management ([docs](https://www.better-auth.com/docs/plugins/admin))
- **Play connector auth** — Play credentials fallback for sign-in and sign-up (see above)
- **OAuth 2.1 Provider** + **JWT** — Enabled when `MCP_ENABLED=true`; issues tokens for MCP clients
  ([docs](https://www.better-auth.com/docs/plugins/oauth-provider), see [MCP endpoints](mcp.md))

## Supported Providers

- Email/password
- GitHub OAuth (when `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` are set)
- Google OAuth (when `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` are set)

## Routes

### Auth (`/app/auth/...`)

- `/app/auth/sign-in` — Login (email/password, Google, GitHub; optional links to magic-link / email-OTP when env flags are set)
- `/app/auth/sign-up` — Registration
- `/app/auth/forgot-password` — Password reset request
- `/app/auth/reset-password` — Password reset form (`?token=`)
- `/app/auth/callback` — OAuth return helper
- `/app/auth/magic-link` — Phase 2 stub (enabled via `NEXT_PUBLIC_AUTH_MAGIC_LINK`)
- `/app/auth/email-otp` — Phase 2 stub (enabled via `NEXT_PUBLIC_AUTH_EMAIL_OTP`)
- `/app/auth/consent` — OAuth consent for MCP clients (when `MCP_ENABLED=true`)

Post-login navigation uses the `redirectTo` query param (see `buildSignInUrlWithReturnPath` in `app/app/lib/sign-in-return-path.ts`).

### Account (`/app/account/...`)

- `/app/account/settings` — Display name, password, connected providers, language, Degapp connection
- `/app/degapp-connect` — Link a Degapp account (`/app/degapp-connect/no-account` for people without one)

## Usage

### Check Session

```typescript
import { authClient } from '@/app/lib/auth';

const { data: session } = authClient.useSession();

if (session?.user) {
  // User is authenticated
}
```

### Protect a Route

```typescript
import { authClient } from '@/app/lib/auth';
import { redirect } from 'next/navigation';

export default function ProtectedPage() {
  const { data: session, isPending } = authClient.useSession();

  if (!isPending && !session) {
    redirect('/app/auth/sign-in');
  }

  return <div>Protected content</div>;
}
```

## Staff access

Staff permissions live in the database, not on Better Auth's `user.role` string.

- **Permission** — the catalog has `admin` and `volunteer`, in `app/domain/permission.model.ts`. Both are seeded. The admin UI does not create
  new codes.
- **Role** — a named set of permissions. People can hold several roles. The effective permissions are the union. A banned person has none.
- **Administrator** — the built-in role (`code` `administrator`) that holds `admin`. It cannot be deleted, and its permissions cannot be
  changed. The first seed assigns it to every non-banned user whose Better Auth role is `admin`. Later seeds leave those assignments unchanged.
- **Volunteer** — the built-in role (`code` `volunteer`) that holds `volunteer`. It cannot be deleted, and its permissions cannot be changed.
  People with `volunteer` or `admin` can open the volunteer area. It uses the public shell and shows the title with a short note on what is
  coming. The `volunteer` permission does not open the admin area.

`user.role` stays on the account for the Better Auth admin plugin (`admin` or `user`). Application checks do not read it. The plugin's own
`/admin/*` routes still do.

Documentation audience (`public`, `user`, `admin`) is separate. It describes who an article is written for. Seeing staff-audience articles
requires the `admin` permission.

API routes use `withPermission(Permission.ADMIN)` from `app/api/with-context.ts`. That loads permissions from the database for the request. The
browser session also receives the same codes, via Better Auth `customSession`, so the admin navigation can hide pages. Server checks do not
trust that session copy.

```typescript
import { useAccess } from '@/app/lib/role';
import { Permission } from '@/domain/permission.model';

const { hasPermission, isPending } = useAccess();
const isStaff = hasPermission(Permission.ADMIN);
```

A verified email domain does not grant staff access. Assign a role on the user in the admin area.
