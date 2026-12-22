### Technical

- `pnpm db:anonymize` leaves users in `ANONYMIZE_KEEP_EMAILS` (comma-separated) untouched: they keep their email, name, password, and Google or GitHub login. Stored OAuth tokens are now cleared for every account.
- `pnpm db:anonymize` matches `DEV_ACCOUNT_EMAIL` without regard to case.
