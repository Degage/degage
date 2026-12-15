### Public features

- Changed: a new, warmer look across the site. Real community photos lead the landing page, headings are friendlier and buttons feel pressable.
- Changed: pages read as clear blocks, with soft-paper sections alternating with light grey bands.
- Changed: each colour now means one thing. Green marks what you chose, yellow your next step, orange a warning, red a no-go and blue a tip.
- Changed: the simulation result shows the next steps to your first shared trip.
- Added: a "Hulp nodig?" link in the header.
- Added: when you have a car onboarding in progress, the dashboard shows it first, with your progress, the next step and a button to continue.

### Admin features

- Changed: the admin uses the same calm colours and fonts as the public site. The grey sidebar is clearly separated from the white content, and the active item is green.

### Technical

- One token set (`--ui-*`) in `app/app/globals.css` with semantic roles (action, selection, highlight, warning, danger, info, success). The shadcn, public, simulation, FAQ and car-onboarding variables point at it. `DESIGN.md` documents the roles.
- New shared classes: `.ui-btn`, `.ui-panel`, `.ui-band` (full-bleed grey band, usable inside narrow columns), `.ui-display`, `.ui-avatar`, `.ui-link`.
- Fonts load through `next/font` (Bricolage Grotesque and Nunito Sans). The Google Fonts `@import` lines in CSS modules are removed.
- New member endpoint `GET /api/car-onboardings/mine` (signed-in user's own onboardings, via `listMyCarOnboardings`).
- Removed `PublicHeroGlow`, the `heroGlow` prop on `PublicShell`, and unused rules from the simulation, FAQ, car-onboarding and public CSS modules.
