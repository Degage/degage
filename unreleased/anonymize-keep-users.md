### Technical

- `pnpm db:anonymize` leaves users in `ANONYMIZE_KEEP_EMAILS` (comma-separated) with a verified email untouched: they keep their email, name, password, and Google or GitHub login. Stored OAuth tokens are now cleared for every account.
- `pnpm db:anonymize` anonymizes listed users whose email was never verified, and prints how many it skipped.
- `pnpm db:anonymize` matches `DEV_ACCOUNT_EMAIL` without regard to case.
