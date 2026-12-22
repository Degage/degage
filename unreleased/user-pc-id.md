### Public features

- Changed: a Degapp account can only be linked by the member it belongs to, once their Degapp id is known.

### Technical

- Added nullable, unique `User.pcId`. Linking a Play account (account page, car onboarding, Play sign-up and sign-in fallback) reads the Play user id from `GET /profile` and refuses with `pc_id_mismatch` when another user has that `pcId` or the user's own `pcId` differs. Every link now makes one extra request to `/profile`.
- `pnpm db:anonymize` clears `User.pcId` for every user.
