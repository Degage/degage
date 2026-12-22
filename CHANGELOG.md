# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.0.12] - 2026-12-22

### Public features

- Added: search for cars and manage reservations from a compatible chat.
- Added: car sharing opens My cars for owners and search for borrowers. My cars shows a weekly calendar for the owner’s cars.
- Added: My cars lists incoming ride requests and lets owners accept or decline them in the app.
- Security: session replay excludes reservation API requests and responses.
- Added: request an available car from its search result and cancel eligible pending or accepted reservations from My reservations.
- Changed: cars you have reserved for the searched period stay visible in the calendar and are removed from the search results.
- Added: My reservations shows rides awaiting details or corrections above upcoming reservations, with direct links to edit ride details in Degapp.
- Fixed: the call-to-action buttons on the home page no longer get cut off on small screens.
- Changed: on small screens, sign-in, sign-up and password reset use the full width instead of a bordered card.
- Changed: the simulation no longer shows errors while you fill in your car details; they appear when you press "Simulate", and the button stays disabled until they are fixed.
- Added: members can enroll for an infosession in the app, see the address or meeting link once enrolled, add it to their calendar and cancel their place.
- Added: enrolled members get a confirmation, a reminder the day before, and an email when the session changes or is cancelled.
- Changed: the car onboarding info session step uses the app's own infosessions once they are switched on, and is completed automatically when the owner was present.
- Added: the infosessions page lets members choose between sessions for borrowers and for car owners, with the matching guidelines.
- Added: the dashboard shows an infosessions card, with your next session when you are enrolled.
- Fixed: the header no longer shifts sideways when the account or language menu opens.
- Changed: a Degapp account can only be linked by the member it belongs to, once their Degapp id is known.
- Changed: a new, warmer look across the site. Real community photos lead the landing page, headings are friendlier and buttons lift when you hover over them and press down on click.
- Changed: pages read as clear blocks, with soft-paper sections alternating with light grey bands.
- Changed: each colour now means one thing. Green marks what you chose, yellow your next step, orange a warning, red a no-go and blue a tip.
- Changed: the simulation result shows the next steps to your first shared trip.
- Added: a "Hulp nodig?" link in the header.
- Added: when you have a car onboarding in progress, the dashboard shows it first, with your progress, the next step and a button to continue.

### Admin features

- Added: admins can manage districts (wijken), each with an optional hub and district antenna, and open an imported district in Degapp. A district used by an infosession cannot be deleted.
- Added: a Degapp button on the user edit page opens the user's profile in the old app when it is known.
- Added: admins manage all infosessions: plan, change, cancel, add people (also to past sessions), mark attendance and keep notes.
- Added: volunteers with the infosession host role plan and run their own infosessions in the volunteer area, also on a phone.
- Added: car owners get the "we missed you" or "fill in your car details" email after the attendance is closed.
- Added: a user's page lists the infosessions that person enrolled for, with the outcome.
- Added: infosessions can be exported as CSV or JSON from the admin list.
- Added: a "Finish import" action links car onboardings to imported enrollments and tells enrollees and hosts about the move from Degapp.
- Changed: the admin uses the same calm colours and fonts as the public site. The grey sidebar is clearly separated from the white content, and the active item is green.

### Technical

- Added: PostHog events for car searches, booking dialog opens and outcomes, cancellation reason codes, and clicks to edit ride details in Degapp. Server telemetry flushes after the API responds.
- Added the `District` model (nullable, unique `pcId` for the legacy import; optional hub and antenna user, both cleared on delete) with REST endpoints under `/api/districts`. Any signed-in user can read districts; writes require `admin`.
- Added `buildLegacyUrl` in `app/domain/legacy-url.ts` to build links to the legacy app from a `pcId`, for districts and users.
- Added `NEXT_PUBLIC_LEGACY_BASE_URL` (default `https://degapp.be`): the legacy app origin for legacy links and the default for `PLAY_CONNECTOR_BASE_URL`.
- Documentation link checks skip URLs listed in `scripts/validate-docs.excludes.json`, including the Flemish vehicle-tax page that rejects GitHub runners.
- Added MySQL 8.0.44 to the local Docker Compose stack, with a DBGate connection, for restoring MySQL dumps.
- Added the `Infosession` and `InfosessionEnrollment` models (legacy `pcId` on sessions), `CarOnboarding.infoSessionEnrollmentId`, the `infosession-host` / `infosession-admin` permissions, the `infosession-host` system role and the `native-infosessions` feature flag.
- Added an hourly cron `GET /api/cron/infosessions`; set up the Vercel cron with `CRON_SECRET` as for the other jobs.
- Added eight infosession email templates; run the email template seed on deploy.
- The import contract for the legacy importer is in `docs/en/infosessions-import.md`.
- Added nullable, unique `User.pcId`. Linking a Play account (account page, car onboarding, Play sign-up and sign-in fallback) reads the Play user id from `GET /profile` and refuses with `pc_id_mismatch` when another user has that `pcId` or the user's own `pcId` differs. Every link now makes one extra request to `/profile`.
- `pnpm db:anonymize` clears `User.pcId`, infosession addresses, coordinates, meeting links, comments, cancellation reasons and enrollment staff notes.
- One token set (`--ui-*`) in `app/styles/ui.css`, plain CSS imported by `app/app/globals.css` and inlined in MCP cards, with semantic roles (action, selection, highlight, warning, danger, info, success). The shadcn, public, simulation, FAQ and car-onboarding variables point at it. `DESIGN.md` documents the roles.
- New shared classes: `.ui-btn`, `.ui-panel`, `.ui-band` (full-bleed grey band, usable inside narrow columns), `.ui-display`, `.ui-avatar`, `.ui-link`.
- Fonts load through `next/font` (Bricolage Grotesque and Nunito Sans). The Google Fonts `@import` lines in CSS modules are removed.
- New member endpoint `GET /api/car-onboardings/mine` (signed-in user's own onboardings, via `listMyCarOnboardings`).
- Removed `PublicHeroGlow`, the `heroGlow` prop on `PublicShell`, and unused rules from the simulation, FAQ, car-onboarding and public CSS modules.

## [0.0.11] - 2026-12-12

### Public features

- Changed: the account menu is in the header and titled with your email. Profile, Change language, support chat, and sign out open from there. On small screens the language menu is no longer shown beside it.
- Added: if more than one area is listed for you, the header shows your name and the area you are in, and lets you switch.
- Added: people with volunteer access can open the volunteer area. It shows the title and a short note on what is coming.
- Added: the last step of a qualifying result lets you start onboarding after you confirm. Starting stays off until an admin turns it on. A simulation that already has an onboarding does not start another.
- Added: when car sharing is turned on, the dashboard card opens that page after you connect the play connect app, then brings you back.
- Added: on the car-sharing page you pick a period and see your favourites and the nearest available cars as tiles, with photo, favourite mark, and availability for that period.
- Added: a week grid under that list includes unavailable nearby cars, from the day before until the day after the searched period. Reserved time and the period you searched show as bars from 7:00 to 23:00, and the hours appear when you point at a bar. Your reservations are highlighted on a car’s row when they overlap those dates.
- Added: your next reservation sits above the search and opens My reservations, with upcoming requests and accepted reservations. Tiles show the car photo, the owner’s name and trip remarks when available, and icons to call the owner and email the car.
- Security: reservation phone and email links are excluded from click analytics and session replay.
- Added: owners receive a welcome email when their car onboarding is created, or when an admin assigns them as owner for the first time.
- Added: you can sign in with the email and password from the play connect app, without signing up first. Signing up with those credentials links the play connect app right away and skips the confirmation email. An email already linked to a play connect account cannot be used to sign up.
- Added: the dashboard asks you to link the play connect app when it is not linked yet. When it is linked, the dashboard explains what this app can do for now and links out to the play connect app for everything else.
- Removed: the sign-in choice between the play connect app and owner onboarding. The sign-in button opens the sign-in page directly.
- Added: a page explains how this app and the play connect app connect, with a page for people who do not have a play connect account yet.
- Changed: a play connect account can be linked to only one account in this app.

### Admin features

- Changed: the account menu is in the header, with the same choices as on the dashboard. Support chat opens from there instead of the sidebar, and the account button is no longer in the sidebar.
- Changed: the sidebar starts with back to the dashboard, then Administration, including onboardings and contracts, and notes that you can press ⌘K to search.
- Added: staff can switch between the dashboard, the admin area, and the volunteer area.
- Changed: staff access is assigned through roles. A verified company email no longer becomes staff on its own. The administrator role includes admin access, and a built-in volunteer role opens the volunteer area without admin access.
- Changed: the last built-in administrator cannot be unassigned or banned. Built-in roles keep their permissions. An administrator cannot add or remove access on them.
- Changed: the users list shows super admin as a check mark, and roles in their own column.
- Added: switches for starting car onboarding from a qualifying simulation, and for car sharing. Both stay off until you turn them on. Car sharing does not add a sign-in option.
- Added: operations is emailed when a car onboarding is created, when an owner uploads a pink form, or when an owner submits a car value counter proposal.

### Technical

- Staff checks read database roles. Better Auth's `user.role` string remains for the auth plugin only.
- Seeding no longer gives the administrator role back to former admins.
- Car sharing fetches `GET /calendar/cars` (nearby cars, favourites first), `GET /calendar/list` (availability for the chosen period), and `GET /carprefs` (favourite car IDs) in parallel. The search limit defaults to 10. Cars and rides stay on the response and are not stored.
- Car thumbnails are proxied from the play connect app (`/api/cars/thumbnails/{pcId}`) through `GET /api/car-sharing/cars/[pcId]/picture`, using the user's play session.
- The week grid fetches `GET /calendarevents/car?id=&separator=` in parallel for the ten nearest cars after probing the first, and fades in with the tiles. Play connect datetimes are parsed as civil time with `@date-fns/tz`. If that body is not reservation intervals, the grid stays out.
- A read-only script reads a downloaded play connect fleet page and matches each car's brand and model onto the catalog. When the brand prefix misses, it rewrites Toyoya, Peugot, Huyndai, Mercedes, FIAT500, and zoe, then matches again. Identical catalog type names count as one match.
- Updated Next.js to 16.4.6, including the November 2026 security fixes. Route handler responses are compressed when they are not already compressed.
- Updated the XML parser used by Google Cloud Storage to 5.12.1.
- Added car-onboarding `button-email` templates for the owner (`car-onboarding-created-email`) and for backoffice (`car-onboarding-created-notification`, `car-onboarding-pink-form-uploaded-notification`, `car-onboarding-car-value-counter-notification`), sent to `SUPPORT_REPLY_TO_EMAIL`.
- Resend send failures are logged via `logger.error`. Optional `throwOnError` (default false) rethrows as `ResendRequestError`.
- Added the `playConnectorAuth` better-auth plugin: a play fallback after `/sign-in/email` and a play-aware hook before `/sign-up/email`. Play logins time out after 8 seconds.
- Play connector emails are stored in lowercase and the column is unique. Lookups match that exact value, so the unique index is used.

## [0.0.10] - 2026-11-08

### Public features

- Added: after the contract is sent, owners see that they still need to sign; once signed, they can download the contract.
- Added: a short disclaimer under the support chat input explaining that chats are with an AI assistant and may be reviewed by Dégage volunteers and staff.
- Fixed: the car simulation now shows a clear error when the first registration date is in the future (and for other invalid car-info fields), instead of only greying out the simulate button.

### Admin features

- Added: admins can turn feature flags on or off (including support chat).
- Added: admins can turn the FAQ hub articles section on or off via the `faq-articles` feature flag.
- Added: contract types with Documenso PDF templates, and contracts that can be sent for signature.
- Added: contract type code `other` for general contracts outside car onboarding.
- Added: admins can start the car-onboarding owner contract from a Contract tab on the onboarding, and can send the signature request again.
- Added: admins can sync a car onboarding row to the configured Google Spreadsheet from Admin wrap-up.
- Changed: new simulation result mails to the support inbox include the requester’s email in the subject so each person gets their own thread.

### Technical

- Changed: support chat follows the in-app feature flag `support-chat` instead of PostHog.
- Removed: `NEXT_PUBLIC_FAQ_ARTICLES_ENABLED`; FAQ hub articles use the `faq-articles` feature flag.
- Added: Documenso integration (`DOCUMENSO_*` env vars) and webhook at `/api/webhooks/documenso`.
- Changed: document reading, car info, price estimates, and documentation embeddings go through the AI SDK. The direct Google client is gone.
- Changed: Gemini calls, including support replies, authenticate with the Vercel AI Gateway key.
- Linked car onboardings to contracts; Documenso redistribute powers contract resend. Signing does not change car-onboarding status fields.
- Added: an agent can implement tickets from a worktree through one pull request, one commit per ticket.
- Added Google Sheets service-account integration (`@googleapis/sheets`) with setup script and health check.
- Car-onboarding spreadsheet mapping lives under `app/actions/car-onboarding/gsheet/` so the Sheets client stays reusable.
- Changed: release notes for a change are written to `unreleased/{feature-slug}.md` and folded into the changelog with `pnpm changelog:collect` before a release.

## [0.0.9] - 2026-10-11

### Public features

- Added: a public FAQ article can open at a short address such as /app/faq/articles/boete. The long address still works.
- Fixed: on a simulation result for a new region, a website or email link in the warning can be clicked.
- Changed: during car onboarding preparation, owner info, car info, and existing insurance stay open before a Degapp account is connected.
- Added: the opening simulation page shows frequently asked questions and the ask-a-question button. Questions marked for every simulation page also appear on the later screens.
- Fixed: after uploading a document on car info, the page stays next to that document.
- Changed: during car onboarding preparation, the car name and share start date come before car stickers.

### Admin features

- Added: admins can set an optional short link on a FAQ article. The link is kept when the article is hidden.
- Added: documentation has an FAQ list for every simulation page.
- Added: admins can search support chats from connected AI tools, with the same filters as the support chat list, without seeing who asked.

### Technical

- Added: MCP tool `search_chat_conversations` (`mcp:admin`) reads the admin support chat search and a single conversation.

## [0.0.8] - 2026-09-24

### Public features

- Changed: when support chat is switched off, opening it shows that chat is currently disabled.
- Changed: a rejected simulation explains the specific reason (mileage, age, price, or quality).

### Admin features

- Fixed: syncing an autofiche no longer shows an error when the car fiche was created and updated.

### Technical

- Added: support chat stream errors are logged and flushed to PostHog.
- Added: support chat follows the PostHog feature flag `support-chat`. Chat stays available when PostHog is not configured.

## [0.0.7] - 2026-09-20

### Public features

- Changed: without an existing insurance contract, car sharing can start from the first of this month only on the 1st; otherwise next month. A date already chosen stays.
- Fixed: a used car being purchased is now rejected when it is older than the hub maximum age.
- Changed: common questions on the home page are managed as documentation.
- Changed: the Help & FAQ page only lists questions tagged for that page.

### Admin features

- Changed: admins can still set a car onboarding share start date to the current month after it has started.
- Fixed: a used car being purchased is now rejected when it is older than the hub maximum age.
- Changed: documentation tags are now FAQ Lists. Admins choose Help & FAQ, home page, simulation, or car onboarding; items with no list appear on Help & FAQ.
- Added: the documentation list can be filtered by audience roles and FAQ lists.
- Changed: overlapping audience roles on a documentation item are reduced to the widest one (public, user, or admin).
- Changed: documentation type is FAQ or Article, and articles can be Available or Hidden.
- Added: saving documentation refreshes search embeddings when the title or body changed; More → Sync all embeddings refreshes every article.

### Technical

- Added: `pnpm docs:sync-embeddings` to regenerate documentation search embeddings from the CLI.

## [0.0.6] - 2026-09-14

### Public features

- Added: frequently asked questions at the bottom of car onboarding pages.
- Changed: articles are hidden by default in the FAQ.
- Changed: if your car onboarding is still incomplete, a reminder email is sent at most once every 7 days.
- Fixed: info session dates use your selected language for the month name.

### Admin features

- Added: documentation can be tagged to show in the car onboarding FAQ, on every page or on a specific step.
- Added: the onboardings list search matches owner name and email, and admins can filter by owner.
- Fixed: info session dates use your selected language for the month name.
- Added: admins can open a user from the users list and update name, role, language, and ban status, including promoting a user to admin.

### Technical

- Changed: documentation URL validation is now `pnpm validate-docs` (was `pnpm docs`, which collided with pnpm’s built-in command).
- Changed: `posthog-js` upgraded from 1.364.7 to 1.427.2 so browser events report a supported web SDK version.

## [0.0.5] - 2026-09-02

### Public features

- Added: if your car onboarding is still incomplete, you may receive a reminder email to continue.
- Fixed: when the support assistant looks up more than one topic in a single reply, all documentation sources stay listed.

### Admin features

- Added: admins can send a preparation reminder email from an onboarding, and incomplete onboardings are reminded automatically every few days.
- Fixed: when editing documentation, you can change the format (plain text or Markdown).
- Removed: documentation is no longer synced from Notion. Existing Notion-sourced articles disappear after this update.

### Technical

- Added: Vercel daily cron for car onboarding preparation reminder emails (`CRON_SECRET`).
- Added: MCP tool to create documentation articles.
- Removed: Notion documentation webhook (`/api/webhooks/notion`), `@notionhq/client`, and all `NOTION_*` environment variables.
- Removed: `DocumentationSource.notion`. The migration deletes Notion-sourced documentation rows, then drops the enum value.

## [0.0.4] - 2026-08-18

### Public features

- Added: during car onboarding, new purchased cars require a proof of purchase
  with the purchase price including VAT visible.
- Changed: fuel types on the simulation page follow the order set by admins.
- Fixed: during car onboarding, the insurer you save is shown again when you
  return to the step.
- Fixed: during car onboarding, info session times now show the correct Belgium
  time.
- Removed: during car onboarding, after connecting Degapp you no longer see a
  disconnect button; disconnect from profile settings instead.
- Changed: when you type a custom car type as Other, the simulation loading
  title uses only the brand (not "Other").
- Changed: during car onboarding, insurers that support instant onboarding let
  you start sharing from the first of this or next month, without the usual
  insurance waiting period.
- Changed: during car onboarding, Save & Next on the last available step takes
  you back to the overview.
- Changed: during car onboarding, the info session list only shows owner
  sessions and no longer includes a type column.
- Changed: during car onboarding, you no longer choose a road assistance plan
  from a list; you only say whether you already have coverage (and until when).
- Added: during car onboarding road assistance, if you already have a plan you
  enter its name.

### Admin features

- Added: email templates are now managed in app.
- Added: car onboarding records include a proof of purchase and the price read
  from it for new purchased cars.
- Added: admins can set a display order for fuel types; the simulation uses that order.
- Added: insurers can be marked as supporting instant onboarding.
- Added: the documentation list row menu includes Delete for manual entries.
- Added: the onboardings list shows preparation as a colored step bar; hover a
  block for the step name, click to open that tab. Individual status columns are
  hidden by default.
- Added: car onboarding detail has an Onboarding menu with an Admin wrap-up tab
  where admins can sync the autofiche to legacy play app.
- Added: car onboarding records include the name of an existing road assistance
  plan.
- Changed: car onboarding no longer requires a desired road assistance plan; the
  plan picker is hidden.
- Added: translation overrides can include clickable website and email links,
  written as [label](https://www.example.com) or [label](mailto:hello@example.com).

### Technical

- Added: `InlineCopy` renders `[label](https://…)`, `[label](http://…)`, and
  `[label](mailto:…)` in public and owner prose translations.

## [0.0.3] - 2026-08-12

### Public features

- Changed: during car onboarding, a green check next to the step title appears
  only when that step is done.
- Added: during car onboarding user info, you enter a house number next to the
  street.
- Changed: during car onboarding, steps with a save action now offer Save & Next
  instead of Next alone.
- Fixed: during car onboarding, you cannot upload another document or continue
  while a file upload is still in progress.
- Added: at the end of car onboarding preparation, you confirm your info and
  commit to car sharing; after that, preparation details are read-only.
- Added: during car onboarding preparation, the last step lets you pick a unique
  name for your car and choose when sharing starts; names are 3–13 characters
  (letters and digits only, no special characters or dashes), and sharing always
  begins on the first of a month (earliest option depends on your insurance).
- Changed: during car onboarding, extra stickers are optional; you can continue
  with only the always-included stickers.
- Changed: car onboarding overview now shows the full journey in three chapters
  (preparation, the switch, ready to share), so you can see what comes after
  preparation.

### Admin features

- Changed: the Columns control on admin tables can be searched, with matches
  highlighted in the list.
- Added: car onboarding records include a house number on user info.
- Changed: car onboarding preparation is Ready only after the owner confirms;
  Finalize shows when they confirmed.
- Changed: Finalize uses Lock / Unlock preparation instead of Start onboarding.
- Added: admins can clear the owner's preparation confirmation from Finalize.
- Added: car onboarding records include a tab for car name and share start date.

### Technical

- Added: play connector can now perform admin-only actions.
- Added: server captures PostHog `user signed up` and `user logged in` events from Better Auth hooks.
- Changed: server-side PostHog uses default batching.
- Fixed: `simulation` event are now captured after create and include the persisted simulation `id`.

## [0.0.2] - 2026-07-16

### Public features

- Changed: after you run a simulation, you are taken to a personal result page
  you can bookmark or reopen later; starting again begins a new simulation.
- Changed: result e-mails now include a link to view your simulation online
  instead of showing the simulation ID.
- Added: during car onboarding, the insurance step always appears; you first
  indicate whether you have an insurance contract, and insurer details are only
  asked when you do.
- Added: during car onboarding, a new road assistance plan step lets you say
  whether you already have a plan (with end date) and choose a desired plan from
  the available options.
- Added: during car onboarding preparation, a new car stickers step lets you
  pick extra sticker designs from a grid; always-included stickers stay selected
  and cannot be removed, and you must pick at least one extra sticker to
  complete the step.

### Admin features

- Added: on a simulation detail page, admins can open the public result page
  for that simulation.
- Added: car onboarding records show whether the owner has an insurance
  contract on the insurance tab; insurer details are optional when they do not.
- Added: car onboarding records include a road assistance plan tab with
  existing plan status, end date, and desired plan.
- Added: admins can manage road assistance plans (name, description, and active
  status per language) from the Car section of the admin menu.
- Added: admins can manage car stickers (name, image, and whether they are
  active or always included).
- Changed: car stickers linked to a car onboarding can no longer be deleted.

### Technical

- Added: MCP tool to list and search towns.
- Added: MCP tool to search car types (requires car brand and fuel type).
- Added: MCP tools to list and read car brands.
- Added: MCP tool to list and search fuel types.
- Added: MCP tools to list, create, and update documentation groups.
- Changed: MCP documentation tool descriptions no longer reference REST endpoints.
- Integration of simple release notes.
- Added: GitHub Action to cut a release from the changelog (patch bump, tag, and GitHub Release).

## [0.0.1] - 2026-07-07

### Public features

- Added: during car onboarding, owners who purchased a used car can upload the pink form (vehicle transfer form).
- Added: during car onboarding, owners of non-purchased cars can upload an inspection certificate when the car is more than four years old; the section stays visible but disabled with an explanation otherwise.
- Added: during car onboarding, upload the front and back of your registration certificate; VIN and licence plate are filled in automatically from the front when readable.
- Added: a clear message when the front photo cannot be read, asking you to upload a sharper picture of the front side.
- Changed: car info in onboarding is read-only and comes from your simulation; registration certificate upload replaces manual car detail editing.
- Changed: the FAQ on the first simulation step now appears at the bottom, consistent with the other steps.
- Added: the public simulation now asks whether the car is a commercial vehicle or partly claimed as business expenses; answering yes shows a warning and blocks continuing.
- Added: when buying a car in the simulation, you can mark it as new or used; for new cars, mileage and first registration are filled in automatically.
- Changed: on the cost scenario screen, the income line is no longer repeated in the cost breakdown.
- Changed: purchased cars show **Value** on the result screen instead of **Estimated value**.
- Changed: the simulation depreciation cost per km is never below the hub minimum.
- Changed: the simulation now enforces a cap on a car's depreciation cost per km.
  When the cost is too high, the estimated car value is automatically adjusted
  within its valuation range to meet the limit; if that isn't possible, the car
  is not accepted and the price criteria are reported as not met.

### Admin features

- Added: car onboarding records include a pink form upload on the car info tab.
- Added: car onboarding records include an inspection certificate upload on the car info tab.
- Added: car onboarding records include VIN and licence plate; admins can view and edit them on the detail form.
- Added: hubs have a new **Min deprec. €/km** setting (bulk-update supported).
- Added: fiscal tax base rates for July 2026 through June 2027.
- Changed: simulation records now show whether a car was **purchased** instead of
  labelled as a "new car", matching how car onboarding describes the same choice.
- Added: admins can bulk-update simulation parameters on selected hubs from the
  hubs list.
- Changed: clarified hub labels for depreciation cost per km limits — the
  standard limit applies on every hub, and electric vehicles share one limit
  with category B.

### Technical

- Changed: car onboarding document uploads run Gemini vision validation before storage
- Added: registration certificate front OCR via Gemini vision
- Changed: consolidated duplicate "Yes" / "No" message keys into shared `common.yes` and `common.no` translations.
