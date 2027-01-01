---
roles:
  - technical
---

# Play connector

The play connector lets an authenticated user link legacy Play backend credentials. The app stores encrypted credentials and a cached session
cookie, then reuses them for server-side requests (e.g. listing infosessions).

## Environment variables

| Variable                        | Required | Description                                                                                     |
| ------------------------------- | -------- | ----------------------------------------------------------------------------------------------- |
| `PLAY_CONNECTOR_ENCRYPTION_KEY` | Yes      | Base64-encoded 32-byte AES key for encrypting stored passwords and session cookies              |
| `PLAY_CONNECTOR_BASE_URL`       | No       | Play backend origin (default: `NEXT_PUBLIC_LEGACY_BASE_URL`)                                    |
| `NEXT_PUBLIC_LEGACY_BASE_URL`   | No       | Legacy app origin for links to legacy records (`buildLegacyUrl`) (default: `https://degapp.be`) |

Generate a key:

```bash
pnpm play-connector:generate-key
```

Copy the output into `PLAY_CONNECTOR_ENCRYPTION_KEY` in `.env`.

## Local and E2E mock backend

For local development or E2E without hitting the real Play backend, use the mock server in [`e2e/play-mock/`](../../e2e/play-mock/).

```bash
pnpm play-connector:mock
```

Set `PLAY_CONNECTOR_BASE_URL=...` (default localhost 3199). Mock login accepts `PLAY_MOCK_EMAIL` / `PLAY_MOCK_PASSWORD`, or falls back to
`E2E_USER_EMAIL` / `E2E_PASSWORD` from [`e2e/.env.e2e`](../../e2e/.env.e2e).

During `pnpm e2e`, global setup starts the mock automatically. You can also run `pnpm play-connector:mock` manually when testing connector flows
against `pnpm dev`.

Mock endpoints:

| Method | Path                    | Description                                                      |
| ------ | ----------------------- | ---------------------------------------------------------------- |
| `POST` | `/login`                | Form login; returns session cookies on success                   |
| `GET`  | `/infosession`          | HTML table with sample infosessions (requires session cookie)    |
| `GET`  | `/infosession/enroll`   | Enroll in session (`?id=` enroll id); requires session cookie    |
| `GET`  | `/infosession/unenroll` | Unenroll from current session; requires session cookie           |
| `GET`  | `/profile`              | HTML profile page with sample user data; requires session cookie |
| `GET`  | `/`                     | Health check                                                     |

## Layers

- `app/play-connector/` — HTTP client, login, cookie parsing, HTML parsers (no database)
  - `admin-mode.ts` — enable admin mode via `GET /admin/set` and merge the upgraded session cookie
  - `cars.model.ts` — optional create-car input schema and Play dropdown enums (`fuel`, `purchaseDate`)
  - `cars.ts` — car name availability (`/cars/page`, admin mode) and create car (`POST /api/cars/new`, regular session)
  - `parsers/infosession-table.parser.ts` — upcoming infosession table rows from `/infosession` HTML
  - `parsers/infosession-chosen.parser.ts` — enrolled "Gekozen infosessie" panel from `/infosession` HTML
  - `parsers/profile-page.parser.ts` — name (first/last), Dégage ID, Verblijfsadres (street/house number/zip/city), GSM from `/profile` HTML
  - `parsers/cars-page.parser.ts` — car names from `/cars/page` `/cars/view` links (exact match for availability)
  - `parsers/reserve-fleet.parser.ts` — car id, name, brand-and-model text, and fuel from a saved `/calendar/cars` page
  - `parsers/calendar-cars.parser.ts` — one `GET /calendar/cars` listing all nearby reservable cars (favourites first, then by distance,
    including cars unavailable in the searched period). Skips bicycles and leaves street addresses out.
  - `parsers/calendar-list.parser.ts` — one `GET /calendar/list` for a chosen period to determine which listed cars are available for that
    window. The first 50 results can confirm availability even for favourites outside the display limit. When the list is incomplete, a missing
    car has unknown availability (`isAvailable: null`).
  - `parsers/car-prefs.parser.ts` — checked favourite car IDs from `GET /carprefs`.
  - `car-picture.ts` — car thumbnail path (`/api/cars/thumbnails/{pcId}`), proxied via `GET /api/car-sharing/cars/[pcId]/picture`.
  - `parsers/calendar-events.parser.ts` — reservation intervals from one `GET /calendarevents/car?id=&separator=` for each of the ten nearest
    listed cars. Degapp answers 400 when `separator` is missing. An unrecognized body leaves the week grid out. Listed cars and rides are not
    written to Postgres.
  - `user-id.ts` — the Play user id from the `/profile/edit?userId=` link on `GET /profile`
  - `match-car-brand.ts` — longest brand prefix, then explicit fleet spellings, then the model prefix (`mercedes` maps to `mercedes-benz`)
- `app/storage/play-connector/` — `PlayConnector` table (encrypted secrets at rest)
- `app/actions/play-connector/` — link, disconnect, status, session cookie orchestration (including admin mode), create car
- `app/actions/play-infosession/` — list owner infosessions (type contains `eigenaar`) and unenroll. Only used while the `native-infosessions`
  flag is off; see [Infosessions (technical)](./infosessions-import.md).

## User pcId

`User.pcId` is the user's id in Play (nullable, unique when set). The app only reads it; a separate import script fills it.

Every Play link reads the Play user id from `GET /profile` and accepts the account only when no other user has that id as `pcId`, and the
linking user's own `pcId` is empty or equal to it. For a user that does not exist yet (Play sign-up), only the first rule applies.

The account page and car onboarding refuse a mismatch with `pc_id_mismatch` (HTTP 409 on the account page, 400 on car onboarding). The Play
sign-up and sign-in fallback leave a mismatch, or an unreadable Play id, to the normal auth flow. The background session refresh does not
re-check: it reuses the email checked at link time.

Play backend datetimes have no timezone. They are Belgium local time (`Europe/Brussels`, CET UTC+1 / CEST UTC+2) and are converted to UTC
instants when parsed. Calendar event strings are converted with `@date-fns/tz` in `app/play-connector/play-local-time.ts`. Info-session strings
are converted in `app/domain/play-infosession.parse.ts`.

### Create car

`createPlayCar(userId, input)` (regular session via `getPlaySessionCookie`) POSTs to Play `POST /api/cars/new` and returns `{ id }` from the
JSON response.

All input fields are optional. Dropdown enums (Play create form):

| Field          | Values                                                                 |
| -------------- | ---------------------------------------------------------------------- |
| `fuel`         | `ELECTRIC`, `DIESEL`, `PETROL`, `HYBRID`, `PLUGINHYBRID`, `LPG`, `CNG` |
| `purchaseDate` | `STILLTOBEPURCHASED`, `LESSTHAN`, `OVERTHAN`                           |

Unset fields are filled with Play defaults (e.g. `fuel: ELECTRIC`, `purchaseDate: STILLTOBEPURCHASED`, `status: REGISTERED`, reservation
defaults `INFINITE` / `THREEMONTHS` / `NONE`).

## Session cookie flow

1. `getPlaySessionCookie(userId)` reads the user's connector row.
2. If a cached cookie exists and `sessionExpiresAt` is in the future, decrypt and return it.
3. Otherwise decrypt the stored password, log in to Play (up to 2 attempts, ~2s apart).
4. On success, encrypt and persist the new cookie and expiry. Only a rejected login marks credentials invalid and starts a five-second backoff.
   A temporary outage leaves the link usable for the next request.
5. A refresh can only store a session for the original link and encrypted credentials. A failed login only updates the row if it has not changed
   since the refresh started.

When a car-sharing read returns the login page or HTTP 401, the app discards only the rejected cookie. The next request refreshes the session.
Unexpected search pages are reported as failed searches so they do not count as zero availability.

### Admin mode session

1. `getPlayAdminModeSessionCookie(userId)` first obtains a normal session via `getPlaySessionCookie`.
2. It calls `GET /admin/set` (no redirect follow) and merges the returned `PLAY_SESSION` into an in-memory cookie header (not persisted).
3. It loads `/` and requires an `a[href="/admin/clear"]` link. If enable fails or that link is missing, it throws `unauthorized`.
4. Admin-mode-only Play actions (e.g. car name availability) should use this helper instead of `getPlaySessionCookie`.

Car onboarding car-name availability uses admin mode via the oldest Code1 admin user (temporary).

### Degapp brand mapping

Save `https://degapp.be/calendar/cars` while logged in, then run:

```bash
pnpm map:degapp-car-brands -- /path/to/Reserveer.html
```

The page lists the reservable fleet. Each car row has the Degapp car name and one free-text brand and model, such as `Opel Zafira`, plus a fuel
label. Bicycles on the same page are counted and left out. The script matches the leading words to a catalog brand, then matches the remaining
words to a catalog type of that brand and fuel. `Benzine` is gasoline, `Elektrisch` is electric, and `Plugin Hybride` is plugin-hybrid. Extra
words still match: `Golf 1.6` matches `GOLF`, while `Golf Variant` matches `GOLF Variant`. `ID3` matches `ID.3`. It prints a JSON report and
writes nothing to Play or to this database.

A match folds case, accents, spaces, and hyphens. When that prefix misses, the script rewrites a few fleet spellings and matches again: `Toyoya`
to Toyota, `Peugot` to Peugeot, `Huyndai` to Hyundai, `Mercedes` to Mercedes-Benz, `FIAT500` to Fiat 500, and `zoe` to Renault ZOE.
`Mercedes C220` then matches with model `C220`. An abbreviation such as `VW` stays unmatched. Two catalog types with the same name and fuel
count as one match.

Each car has a brand result and a type result. A type is `confident`, `suggested` when the brand matches and no catalog type does, or
`conflict`. Unmatched brand-and-model strings are listed once. Suggested types are listed once per brand, fuel, and model text. A confident
match on an inactive catalog row includes `isActive: false`.

`// TODO: replace oldest-admin lookup with a dedicated admin-mode play connector account.`

## API

| Method   | Path                                       | Description                                                                                                                                                 |
| -------- | ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET`    | `/api/play-connector`                      | Current user's connector status: `missing`, `success`, or `failing`                                                                                         |
| `PUT`    | `/api/play-connector`                      | Link credentials (`email`, `password`); validates login before storing                                                                                      |
| `DELETE` | `/api/play-connector`                      | Remove linked credentials                                                                                                                                   |
| `GET`    | `/api/play-infosessions`                   | List parsed owner infosessions from the Play backend (upcoming table filtered to type containing `eigenaar` + chosen session when enrolled)                 |
| `PUT`    | `/api/play-infosessions/unenroll`          | Unenroll from the current Play infosession (legacy platform only; does not update car onboarding)                                                           |
| `PUT`    | `/api/car-onboardings/{id}/play-connector` | Link credentials during car onboarding; on success fetches Play profile and pre-fills empty `street`, `town` (by zip + city), and `phone` on the onboarding |

A Play email can be linked to only one app account. `email` is unique and stored in lowercase, and lookups use that exact value.
`PUT /api/play-connector` returns `409` with code `play_email_already_linked` when another user already linked it, or when another user already
signs in with that email.

## Sign-in and sign-up with Play credentials

The better-auth plugin in `app/auth-plugins/play-connector.plugin.ts` uses Play as a fallback credential check. See
[Authentication](authentication.md#play-degapp-credentials) for the flow. `resolvePlaySignInFallback` decides what happens:

| Result     | When                                                                  | Effect                                                   |
| ---------- | --------------------------------------------------------------------- | -------------------------------------------------------- |
| `existing` | A connector with this Play email exists                               | Sign in as its owner; store the new password and cookie  |
| `link`     | A user with this email exists without a connector                     | Link the connector, mark the email verified, sign in     |
| `verify`   | A user with this email exists, linked to a different Play email       | Keep the existing link, mark the email verified, sign in |
| `create`   | No connector and no user                                              | Create a verified user (name from Play `/profile`)       |
| `null`     | Play rejected the credentials, or Play could not be reached (timeout) | The original sign-in error is returned                   |

`loginToPlay` times out after 8 seconds. A timeout counts as a failed Play login.

## UI

- `/app/degapp-connect` — dedicated page that explains the link and shows the link form. Accepts `?redirectTo=` (allowlisted:
  `/app/car-sharing`, `/app/dashboard`).
- `/app/degapp-connect/no-account` — explains that members must sign up on degapp.be first.
- Dashboard — shows a card in the card row, the same size as the other cards, that links to `/app/degapp-connect` when the user has no connector
  (`missing`). That card matches the other cards and uses a shiny gradient border. When a connector exists (`success` or `failing`), a card of
  the same size lists what Deel je auto can do and links out to Degapp.
- Account settings → **Play connector** tab (`/app/account/settings`) shows the status and offers disconnect.
- Car onboarding → **Play connector** step uses the onboarding-specific connect endpoint above and does not offer disconnect.

The link form is shared as `PlayConnectorLinkForm` (`app/app/components/account/play-connector-link-form.tsx`).
