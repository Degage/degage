### Public features

- Fixed: saving the insurer step of a car onboarding again without changes no longer clears the chosen start of sharing.
- Fixed: a registration certificate is accepted when its first registration date cannot be read; the date stays open.

### Admin features

- Fixed: dates you pick for a car onboarding, euro norm or contract stay on that day. They were stored a day early, so Degapp, the Google Sheet and exports could show the day before, or the wrong build year for a car registered on 1 January.
- Fixed: a contract started just after midnight without a share start date gets today's date.
- Fixed: clearing the end date of a euro norm, or the first registration or insurer contract start of a car onboarding, is now saved.

### Technical

- Changed: 12 date-only columns on `CarOnboarding`, `Simulation`, `EuroNorm`, `CarTaxBaseRate`, `CarTaxFlatRate` and `Contract` are now `DATE`. Six migrations first move existing values to their day in Belgium.
- Changed: the API and the `create_simulation` MCP tool exchange these fields as `YYYY-MM-DD` and reject a date with a time.
- Added `app/domain/calendar-date.ts`, the type and helpers for days without a time.
