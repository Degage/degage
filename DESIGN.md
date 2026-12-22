# Design spec

> **Purpose:** A single reference so every new screen, tool, or build session shares the same visual language. Use it as context when generating mockups or briefing developers.

---

## Tone & atmosphere

| Do                         | Don’t                      |
| -------------------------- | -------------------------- |
| Warm, cooperative          | Cold, corporate            |
| Grounded, pragmatic        | Silicon Valley hype        |
| Transparent about criteria | Vague or mysterious        |
| Respectful (“your car”)    | Clinical (“vehicle #4829”) |
| Honest on rejection        | Confetti on approval       |

The product should feel like neighbours explaining it over coffee, not an insurance form. Warmth comes from real community photos, plain language, warm ink and type — not from decoration.

**People first.** Real photos and the community’s own facts (580+ owners, 8.000 members, 25+ years) sit next to claims. Never invent names, quotes, testimonials or numbers. `CommunityVoice` is built to hold a real member quote later; until then it carries existing copy.

---

## Tokens

One token set in `app/styles/ui.css` (`--ui-*`), imported by `app/app/globals.css`. It is plain CSS (no Tailwind directives, `@apply` or `@import`) so it can be used outside the Next.js build: MCP cards inline it in the chat iframe. The shadcn variables (`--background`, `--primary`, `--border`, `--ring`, `--sidebar-*`, …) and the per-area sets (`--public-*` in `public-theme.module.css`, `--sim-*` in `simulation.module.css`, the FAQ and car-onboarding modules) all point at these tokens. Do not add hex values in components; use a token or a shadcn utility (`bg-card`, `text-muted-foreground`, …).

### Surfaces and ink

| Token                         | Value                  | Use                                                            |
| ----------------------------- | ---------------------- | -------------------------------------------------------------- |
| `--ui-bg`                     | `#FDFBF6` (soft paper) | Page base, public header                                       |
| `--ui-surface`                | `#FFFFFF`              | Panels, cards, inputs, tables, admin content                   |
| `--ui-band`                   | `#F4F1EC`              | Section bands, admin sidebar, read-only fields, neutral badges |
| `--ui-hairline`               | `#E9E4DC`              | Band edges, panel rings, table rows                            |
| `--ui-input-border`           | `#D6CEC2`              | Inputs, secondary button edge                                  |
| `--ui-ink` / `--ui-ink-muted` | `#2F2433` / `#645767`  | Text: plum ink, muted body and hints                           |

### One colour, one meaning

Each colour has exactly one job. Never reuse a role’s colour for another meaning.

| Role      | Background         | Text      | Mark                                   | Used for                                                                   |
| --------- | ------------------ | --------- | -------------------------------------- | -------------------------------------------------------------------------- |
| Action    | `#2E7D32`          | `#FFFFFF` | bottom edge `#1E5A22`                  | Primary buttons, links, ticks                                              |
| Selection | `#EEF6EE`          | `#1E5A22` | 2px `#2E7D32` border **and** a check   | Selected tile, chosen scenario, active tab, active admin nav, selected row |
| Highlight | `#FFE7A8` (butter) | ink       | —                                      | “Your next step” only (dashboard, closing CTA, onboarding current phase)   |
| Warning   | `#FBE6D8`          | `#8A3B12` | `#E08A50` left bar and a triangle icon | Conditional situations, manual review, pending reservations                |
| Danger    | `#FBE8EB`          | `#A3283A` | —                                      | No-go result, errors, destructive actions                                  |
| Info      | `#E8F0F9`          | `#1F4F82` | 1px `#C6D8EE` border and an “i” icon   | Tips, notices, neutral explanations                                        |
| Success   | `#E3F2E1`          | `#1E5A22` | icon, **no** border                    | Positive outcomes, “Ja”/“Actief” badges                                    |
| Avatar    | `#F6B38E` (peach)  | ink       | —                                      | Initials avatars and the “580+” disc only                                  |

**Rules:** butter is the only yellow and never means selection or warning. Selection and success are both green: selection always has the border and check, success never has a border. Warnings and tips always carry their icon, so colour is never the only signal. Neutral containers (criteria lists, plain panels) are white or the band, never a colour.

All text pairs pass WCAG AA (4.5:1). The one exception, forest on the success mint (4.4:1), is only used for numbers of 26px and larger.

### Shape and depth

| Token                 | Value                                       | Use                                         |
| --------------------- | ------------------------------------------- | ------------------------------------------- |
| `--ui-radius-panel`   | 16px                                        | Panels, cards, photos (24px on hero photos) |
| `--ui-radius-control` | 10px                                        | Buttons, inputs, selects                    |
| full                  | 999px                                       | Avatars and badges only                     |
| `--ui-shadow-panel`   | 1px hairline ring + `0 1px 2px` soft shadow | The only shadow; panels on the page base    |
| `--ui-focus-ring`     | 3px forest ring at 40%, 2px offset          | Every focusable element                     |

No gradients, glows or icon-in-tinted-square wells.

---

## Typography

Both fonts are bundled in `app/fonts/` and load through `next/font/local` in `app/layout.tsx`. They are exposed as `--font-display` and `--font-sans` in Tailwind. MCP cards embed the same files.

| Role    | Font                          | Use                                                       |
| ------- | ----------------------------- | --------------------------------------------------------- |
| Display | Bricolage Grotesque 600 / 700 | Every `h1`, section headings, big numbers (`.ui-display`) |
| Body    | Nunito Sans 400 / 600 / 700   | Body copy, labels, buttons, tables                        |

- Titles 28–56px, line-height ~1.05–1.15. Body 15–18px.
- Labels are sentence case and short, never uppercase with tracking.
- Numbers in tables use tabular sans figures, not mono.

The logo wordmark is set in Leckerli One (with a hand-drawn “!”); it is an image, not a UI font.

---

## Layout

### Sections and bands

Pages read as distinct blocks at a glance. Full-bleed sections alternate between the page base and the grey band (`.ui-band`: band colour with a hairline at both edges), with 80–96px vertical padding and a heading per section. `.ui-band` works inside narrow columns: it paints full width behind its content.

- Panels on a band are white. Panels on the page base get the hairline ring.
- Never nest panels.

### Public pages (shared chrome)

| Piece            | Location                                            | Notes                                                              |
| ---------------- | --------------------------------------------------- | ------------------------------------------------------------------ |
| Theme mapping    | `app/app/components/public/public-theme.module.css` | `--public-*` variables pointing at the global tokens               |
| Layout utilities | `app/app/components/public/public-layout.ts`        | Container widths, section spacing                                  |
| Header           | `app/app/components/public/public-header.tsx`       | Fixed, page tint, logo, “Hulp nodig?”, language, sign-in/user menu |
| Shell            | `app/app/components/public/public-shell.tsx`        | Wraps header + main; use on FAQ, simulation, etc.                  |

- **Header:** fixed, on the page tint; a hairline appears only after scrolling. It shows only the logo and actions — page titles belong in the content (`h1`).
- **Widths:** `max-w-6xl` for public pages and header; 700px single-column flow steps; 880px two-column flows (`publicContainerNarrow`).
- **Spacing:** 8px grid (8 · 16 · 24 · 32 · 48), sections 80–96px.

### Areas

| Area           | Who                       | Layout                                                                                                 |
| -------------- | ------------------------- | ------------------------------------------------------------------------------------------------------ |
| Dashboard      | Everyone signed in        | Public header; greeting with initials avatar, one butter “next step” panel, other actions on a band    |
| Volunteer area | Volunteer or admin access | Public header and a page with the title and a note on what is coming                                   |
| Admin          | Admin access              | Grey sidebar (hairline edge), white content; page title in the header in the display font; ⌘K searches |

---

## Components

Shared classes: `.ui-btn` (+ `-primary`, `-secondary`, `-sm`), `.ui-panel` and `.ui-display` in `ui.css` (also used by MCP cards); `.ui-link`, `.ui-ghost`, `.ui-avatar`, `.ui-band` and `.ui-section-rule` in `globals.css`. The shadcn `Button`, `Badge`, `Input`, `Card`, `Table`, `Tabs` and `Avatar` are styled to match.

### Buttons

- **Primary:** forest, white text, 10px radius, 3px darker bottom edge that compresses when pressed.
- **Secondary:** white with a 1.5px `--ui-input-border` ring and the same pressable edge.
- **Ghost / link:** plum or forest text, underlined.
- **Disabled:** flat band background, muted text, no edge, not-allowed cursor. When a choice is required first, add a hint (“Kies eerst een optie”).
- One primary button per screen. “Back” is always secondary.

### Selection tile

White tile with a flat inline-SVG illustration (no emoji). Selected: selection background, 2px forest border, check in the corner.

### Field

Label above the input in sentence case. Input: white, 1.5px `--ui-input-border`, 10px radius; focus shows the focus ring. Hint only when needed, one sentence.

### Banners

Warning, info, danger and success banners use their role colours from the table above, with the icon. Only show a banner when the condition applies.

### Badges

Soft role fills with full radius: success mint, neutral band, danger rose, warning terracotta. No outlined pills.

### Tables (admin)

White surface, hairline row dividers, hover in the page tint, selected rows in the selection colour. Header row white with muted text. Description links are ink and underline on hover only.

### Result blocks (simulation)

| Outcome   | Treatment                                                                              |
| --------- | -------------------------------------------------------------------------------------- |
| Go        | Success panel (“Goed nieuws”), three big numbers, check list, then “Wat nu?” on a band |
| No-go     | Danger colours, plain explanation                                                      |
| Edge case | Warning colours with the triangle icon                                                 |

### Step list

Numbered circles; the current step is butter (your next step), done steps use success, future steps are neutral.

---

## UX principles

1. **Progressive disclosure.** Show only what’s needed now. FAQ and cost breakdown start collapsed.
2. **At most two supporting blocks per screen** beside the main story.
3. **One primary action per screen.**
4. **Clear sections.** Every page reads as distinct blocks: bands, hairlines and headings, not cards inside cards.
5. **One colour, one meaning.** If two things share a colour, they share a meaning.
6. **Visual distinction over decoration.** Icons only when they carry meaning; no emoji as illustration.

---

## Content principles

| Element      | Guideline                                       |
| ------------ | ----------------------------------------------- |
| Page title   | In page content (`h1`), not in the fixed header |
| Intro body   | Max 1–2 sentences on hub / step openers         |
| Field label  | 2–4 words, sentence case                        |
| Field hint   | Only if needed; max one sentence                |
| Button copy  | 2–5 words + arrow (→ / ←) where useful          |
| FAQ question | User voice (“Why…?”, “How does…?”)              |
| FAQ answer   | Max 3 sentences                                 |
| Disclaimer   | Small, muted                                    |

**Tone:** personal but not cutesy. Prefer “your car” over “the vehicle.” Avoid exclamation marks in routine UI.

---

## Per-screen checklist

```
□ Uses PublicShell on new public routes?
□ Page title in content, not in the fixed header?
□ Sections clearly separated (band / hairline / heading)?
□ Colours from the token roles only, one meaning each? No hex in components?
□ Selection = green border + check; warning = terracotta + icon; butter only for "next step"?
□ Display font for titles, Nunito for UI; no uppercase tracked labels?
□ Radius 16 / 10 / full; only the one panel shadow?
□ No glows, gradients, emoji or icon wells?
□ One primary button; disabled state explained when needed?
□ Stacks cleanly below 768px?
```

---

## What this spec does not cover

- **No Figma specs.** Functional–visual reference only.
- **No code architecture** beyond the files named above.
- **No final copy.** Strings live in `messages/*.json`.
- **No motion specs.** Keep motion subtle and respect `prefers-reduced-motion`.
