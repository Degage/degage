---
title: MCP endpoints
roles:
  - technical
---

# MCP endpoints

The optional [Model Context Protocol](https://modelcontextprotocol.io/) server exposes documentation, simulation and car-sharing tools to
compatible clients. The server is **disabled by default**.

## Enable

Set in `.env`:

```bash
MCP_ENABLED=true
```

Run database migrations so OAuth Provider tables exist (`pnpm db:migrate`).

## Endpoint

URL: `/mcp`

| Tool                          | OAuth scope | Description                                                                       |
| ----------------------------- | ----------- | --------------------------------------------------------------------------------- |
| `search_documentation`        | `mcp:user`  | List and search help documentation articles (non-admins see public docs only)     |
| `search_documentation_groups` | `mcp:user`  | List and search documentation groups (labels for organising help articles)        |
| `search_fuel_types`           | `mcp:user`  | List and search fuel types with code, price, and CO₂ contribution                 |
| `search_car_brands`           | `mcp:user`  | List and search car brands with code and locale names                             |
| `read_car_brand`              | `mcp:user`  | Read a single car brand by UUID                                                   |
| `search_car_types`            | `mcp:user`  | List and search car types (requires brandId and fuelTypeId)                       |
| `search_towns`                | `mcp:user`  | List and search towns by zip, name, or municipality                               |
| `create_simulation`           | `mcp:user`  | Run and persist a car eligibility simulation; returns summary and public link     |
| `create_documentation`        | `mcp:admin` | Create a documentation article (full object, all translations required)           |
| `update_documentation`        | `mcp:admin` | Replace a documentation article (full object, all translations required)          |
| `create_documentation_group`  | `mcp:admin` | Create a documentation group with sort order and locale translations              |
| `update_documentation_group`  | `mcp:admin` | Replace a documentation group (full object, all translations required)            |
| `search_chat_conversations`   | `mcp:admin` | Search support chats with the same filters as the admin list; omit name and email |

MCP is a peer interface to REST (`/api/*`), not nested under it.

### Car-sharing tools

These tools use the Degapp account linked to the signed-in Dégage account. Search uses the location configured in Degapp. Enter dates and times
as `YYYY-MM-DDTHH:mm` in Europe/Brussels. The app remains the place to see pickup notes and owner contact details.

The `car-sharing` feature flag that controls access to the webapp’s car-sharing pages also controls these MCP tools and cards. MCP checks the
flag on each request. When the flag is off, car-sharing tools and cards are unavailable, including actions from cards already open in chat.

The two read tools attach an MCP Apps view for inline car and reservation cards in English, Dutch, or French. If the client supports calls from
MCP Apps and the connection has the write scope, cards can request, cancel, approve or decline a reservation. The card shows the car and period
before confirmation and asks for a reason where required. It displays the outcome and asks the user to check Dégage before trying again if the
outcome could not be verified. Clients without MCP Apps support retain the conversational tools. Refresh the connector to pick up the updated
card resource and test it in a new chat.

The cards use the same stylesheet and bundled typefaces as the webapp.

| Tool                         | OAuth scope             | Description                                                             |
| ---------------------------- | ----------------------- | ----------------------------------------------------------------------- |
| `search_available_cars`      | `mcp:car-sharing:read`  | Find available cars for a time period                                   |
| `list_car_sharing`           | `mcp:car-sharing:read`  | Get upcoming reservations, owned cars or incoming requests using `view` |
| `request_car_reservation`    | `mcp:car-sharing:write` | Request a car with a message for its owner                              |
| `cancel_car_reservation`     | `mcp:car-sharing:write` | Cancel an eligible upcoming reservation with a reason                   |
| `review_reservation_request` | `mcp:car-sharing:write` | Approve or decline a request for a car you own using `decision`         |

### Test car sharing

1. On a test deployment over HTTPS, enable MCP and the `car-sharing` flag. Set `BETTER_AUTH_URL` to the deployment’s public origin and verify
   that OAuth discovery and the `/mcp` endpoint are reachable.
2. Connect an MCP client using the deployment’s `/mcp` URL and OAuth. Reconnect if the OAuth client was registered before the car-sharing scopes
   were added. Use a client with MCP Apps support to test the cards.
3. Use a test borrower account linked to Degapp. Ask for available cars for a specific future period, choose a result, and check the car, period
   and message in the write confirmation. Verify that the reservation is pending or confirmed in **My reservations**.
4. Open a separate conversation connected as the test owner. List the incoming requests, then approve the selected request. Verify the confirmed
   status as the borrower. Cancel the reservation from that account while early cancellation is available. To test refusal, make a second
   request and decline it as the owner with a reason.

A request can be pending or immediately confirmed. If Degapp may have made a change but its status could not be verified, check the app before
retrying. The local protocol test exercises both accounts without talking to Degapp:

```bash
pnpm exec vitest --no-watch tests/mcp/car-sharing-flow.spec.ts
```

## Prompts

| Prompt              | Description                                                                                                                                  |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `create_simulation` | Guides collecting inputs for an existing car or a car being purchased, resolving entities via search tools, then calling `create_simulation` |

Optional prompt argument `situation`: `existing` or `purchase` to skip the initial situation question.

## OAuth

When `MCP_ENABLED=true`, Better Auth loads the [OAuth 2.1 Provider](https://better-auth.com/docs/plugins/oauth-provider) plugin with:

- Dynamic public client registration
- PKCE (S256)
- Scopes: `openid`, `profile`, `email`, `offline_access`, `mcp:user`, `mcp:admin`, `mcp:car-sharing:read`, `mcp:car-sharing:write`
- Consent UI at `/app/auth/consent`

Discovery:

- `/.well-known/oauth-authorization-server/api/auth` (canonical; root alias also served)
- `/.well-known/openid-configuration/api/auth`
- `/.well-known/oauth-protected-resource/mcp` (root alias also served)

Protected resource metadata lists the Better Auth issuer (`{BETTER_AUTH_URL}/api/auth`) in `authorization_servers`.

## Connect an MCP client

1. Add the remote MCP server URL ending in `/mcp`.
2. Sign in with OAuth in the browser.
3. Email/password sign-up may complete OAuth, but tools return an error until the email is verified.

## Authorization rules

- JWT audience must match `{BETTER_AUTH_URL}/mcp`.
- `tools/list` only includes tools the caller is allowed to use (scope, email verification, ban status, and admin role for
  `create_documentation`, `update_documentation`, `create_documentation_group`, `update_documentation_group`, and `search_chat_conversations`).
- Each tool re-checks authorization at invocation time.
- Banned users are rejected.
- Unverified email/password users cannot call tools (OAuth may still complete).
- `create_documentation`, `update_documentation`, `create_documentation_group`, `update_documentation_group`, and `search_chat_conversations`
  also require `admin` role at runtime.
- `search_chat_conversations` is read-only. It uses the admin support chat search (user and channel filters). Names and email addresses are
  omitted. Passing `id` returns that conversation and its messages, including cited article title and url.

## Analytics

When PostHog is configured (`NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN` + `NEXT_PUBLIC_POSTHOG_HOST`), the MCP server is wrapped with
[`@posthog/mcp`](https://posthog.com/docs/mcp-analytics/installation) (`instrument` in `app/mcp/create-route.ts`). Car-sharing tools use
explicit events for search, booking, and cancellation, tagged with `source: mcp`. A search ID links a booking request to the search. These
events omit tool messages, notes and results containing personal information. Events are attributed to the OAuth user and carry the same
`request_id` as the log lines. Events, logs and traces are flushed once the response, including a streamed one, has finished.

## Code layout

- Config: `app/mcp/config.ts`
- Route: `app/mcp/route.ts`
- Tools: `app/mcp/tools/`, each registered through `registerMcpTool` (`app/mcp/tools/register-tool.ts`), which checks the auth context, scope
  and permission before the tool runs
- Request context: `app/mcp/create-route.ts` runs every MCP request inside `withRequestContext` (token user, default locale, a request id for
  logs and analytics), so tools do not set one themselves
- Prompts: `app/mcp/prompts/`
- Auth server: `app/auth.ts` (conditional `oauthProvider` + `jwt` plugins)
