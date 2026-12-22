### Admin features

- Added: admins can manage districts (wijken), each with an optional hub and district antenna, and open an imported district in Degapp.
- Added: a **Degapp** button on the user edit page opens the user's profile in the old app when it is known.

### Technical

- Added the `District` model (nullable, unique `pcId` for the legacy import; optional hub and antenna user, both cleared on delete) with REST endpoints under `/api/districts`. Any signed-in user can read districts; writes require `admin`.
- Added `buildLegacyUrl` in `app/domain/legacy-url.ts` to build links to the legacy app from a `pcId`, for districts and users.
- Added `NEXT_PUBLIC_LEGACY_BASE_URL` (default `https://degapp.be`): the legacy app origin for legacy links and the default for `PLAY_CONNECTOR_BASE_URL`.
