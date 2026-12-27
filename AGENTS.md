# Agent instructions

Shared instructions for every coding agent working in this repository (Cursor, Claude Code, and any tool that reads `AGENTS.md`). This file is the single source of truth: Cursor loads `AGENTS.md` natively and Claude Code loads it through `CLAUDE.md`. Edit the rules here, not in tool-specific files.

Task-specific guidance lives in skills under `.claude/skills/{name}/SKILL.md` (the open Agent Skills format, discovered by both Claude Code and Cursor). Load a skill when its task comes up:

| Skill                          | Use when                                                                         |
| ------------------------------ | -------------------------------------------------------------------------------- |
| `domain-models`                | Creating or editing files in `app/domain/`, or adding an entity                  |
| `i18n`                         | Adding or changing user-visible strings, locales, or translated database content |
| `release-announcements`        | Writing the Dutch Discord release announcement for admins                        |
| `dependency-security-upgrades` | Reading security/Dependabot alerts and upgrading dependencies                    |
| `fully-self-driving`           | Taking an implementation from a ticket or short spec to a pull request           |
| `review-pr`                    | Reviewing a pull request or preparing a review                                   |

## Package Manager

Use pnpm (defined in `package.json`). Use pnpx instead of npx.

```bash
# Install dependencies
pnpm install

# Run a package binary
pnpx <command>
```

### Documenting New Packages

When installing new packages, **always** add an entry to the "Package Log" table in `README.md`. This helps maintain a clear record of why each dependency was added.

Format:

```markdown
| Reason for package | package-name |
```

Example:

```markdown
| Data Table | @tanstack/react-table |
```

Note: ShadCN components are added via `pnpm dlx shadcn@latest add <component>`. Check `package.json` after installation to see if new packages were added and document them accordingly.

## Architecture Overview

This codebase follows domain-driven design. All application code lives in `app/`.

### Folder Structure

```
app/
├── domain/      # Domain models (shared backend + frontend)
├── storage/     # Repository pattern (Prisma ORM)
├── actions/     # Business logic
├── api/         # REST API endpoints
└── app/         # Frontend (Next.js client)
```

### Adding a New Entity

Follow this order:

1. **Domain** (`app/domain/`)
   - Create `{entity}.model.ts` with Zod schema and TypeScript type
   - Create `{entity}.filter.ts` for search/pagination filters
   - If the entity references others (brand, fuel type, region, etc.): use **idName objects** (`idNameSchema` from `@/domain/id-name.model`) for those relations on the model returned by the API, not flat IDs only. See the `domain-models` skill (Relations: use IdName objects).

2. **Storage** (`app/storage/`)
   - Add model to `schema.prisma`
   - Create `{entity}/` folder with mappers and CRUD operations
   - **Prisma migrations**: Never manually create or edit migration SQL files — Prisma generates them from `schema.prisma`.
     - **Cloud / background agent** (remote container, e.g. Cursor Cloud Agents or Claude Code on the web): After updating `schema.prisma`, you **must** run the migration yourself, commit the generated files, and verify the database is up to date:
       ```bash
       pnpm db:migrate --name {migration_name}
       ```
       Use a short, descriptive snake_case name (e.g. `add_car_trim`). If migration fails (missing DB, env, or Docker), fix the environment and retry before finishing the task.
     - **Local agent** (on a developer's machine, e.g. Cursor desktop or the Claude Code CLI): Only change `schema.prisma`, then prompt the developer to run `pnpm db:migrate --name {migration_name}` manually. Do not run migrations in this mode.

3. **Actions** (`app/actions/`)
   - Create `{entity}/` folder with business logic functions
   - Actions use storage repos, never Prisma directly

4. **API** (`app/api/`)
   - Create REST endpoints following existing patterns
   - Always validate input with Zod schemas
   - Use `app/api/utils.ts` helpers for responses
   - Routes call actions, never `@/storage`
   - Map `AppError` in `app/api/utils.ts`

5. **Frontend** (`app/app/`)
   - Feature code goes in `app/app/{entity}/`
   - Use Tailwind + ShadCN UI components

### Key Patterns

#### Domain Models

```typescript
// app/domain/example.model.ts
import * as z from 'zod';

export const exampleSchema = z.object({
  id: z.uuid().nullable(),
  name: z.string().min(1).max(100),
  createdAt: z.date().nullable().default(null),
  updatedAt: z.date().nullable().default(null),
});

export type Example = z.infer<typeof exampleSchema>;
```

#### Storage Mappers

```typescript
// app/storage/example/example.mappers.ts
export const dbExampleToDomain = (db: Prisma.ExampleGetPayload<...>): Example => ({ ... });
export const exampleToDbExample = (example: Example): Prisma.ExampleCreateInput => ({ ... });
```

#### Actions

```typescript
// app/actions/example/create.ts
import { exampleSchema } from '@/domain/example.model';
import { dbExampleCreate } from '@/storage/example/example.create';

export const createExample = async (example: Example): Promise<Example> => {
  const validated = exampleSchema.parse(example);
  return dbExampleCreate(validated);
};
```

### After Writing Code

```bash
pnpm run lint:fix && pnpm run format:fix
```

## In-Code Comments and Docstrings

Rely on **clear names**, **straightforward structure**, and **types** so readers understand the code without narrative.

### Default

- **Do not** add JSDoc, `/** … */`, or block comments that merely repeat what the signature or a quick read already shows.
- **Do not** add docstrings on obvious private helpers, CRUD handlers, or UI event handlers.
- **Avoid** commenting every section or restating framework behavior (e.g. “fetch data on mount”).

### When a short comment is OK

Use a **brief** line comment only when the code cannot be made obvious cheaply, for example:

- A **non-obvious invariant**, edge case, or workaround (ideally with a ticket or issue reference if external).
- **Safety or correctness** constraints that are easy to break later.
- **Public or stable APIs** consumed across package boundaries—minimal JSDoc for contract (params, return, errors), not a tutorial.

### Documentation belongs elsewhere

- **User-facing** or **operator** documentation → `docs/` (see Documentation), not long comments in source.
- **Architecture** and entity flow → the Architecture section and the `domain-models` skill, not duplicated in file headers.

### Refactors

- Do **not** remove existing comments or docstrings **unrelated** to the current task.
- When touching a function, you may **trim** redundant docstrings if they only duplicate types or the function name.

## Documentation

Functional documentation lives in `docs/`. Keep it current when modifying features.

### Structure

- One file per feature/topic per language: `docs/{locale}/{feature}.md` (e.g. `docs/en/simulation.md`, `docs/nl/simulation.md`, `docs/fr/simulation.md`). Locales: `en`, `nl`, `fr`.
- Each doc **must** include YAML front matter with **roles** (target audience):

```yaml
---
roles:
  - technical # for developers: implementation, APIs, config, code
  - admin # for administrators: how to use/operate (non-technical)
  - user # for end users: product usage (non-technical)
---
```

Use one or more roles per doc. Docs with role **admin** or **user** must stay non-technical (no code, file paths, or implementation details).

### Guidelines

- Write for the audience implied by the doc's roles.
- **Technical**: include purpose, usage, code examples; link to external docs for libraries.
- **Admin / user**: plain language; what the system does and how to use it; no code or APIs.
- Keep docs concise. Update them when changing related code.

### Admin zone entity docs

For every entity that has an admin zone page (`app/app/admin/{entity}/`):

- Create or update **`docs/{locale}/{entity}.md`** with role **admin** for each locale. Use the same terminology as in the app (see `messages/{locale}.json`, e.g. `admin.{entity}.title`, `admin.{entity}.columns.*`).
- Content: a **short purpose** (one or two sentences) and a **properties table**.
- The table lists each property (column/field shown in the admin) and a brief description. Omit UI-only columns (e.g. select, actions).
- When you add, rename, or remove columns or fields on an admin entity page, update the corresponding doc and its properties table so they stay in sync.

### When to Document

Document a feature when it:

- Has configuration or environment variables
- Integrates external services or libraries
- Has non-obvious behavior or conventions
- Has an admin zone page (see Admin zone entity docs above)

## Release Notes

Do **not** edit `CHANGELOG.md` during feature work. Concurrent agents conflict on that file.

Write notes to `unreleased/{feature-slug}.md` in the same change that ships a
user-, admin-, or developer-visible change. One kebab-case file per feature.
If that file already exists on this branch, append to it.

Never fold `unreleased/` into `CHANGELOG.md` unless the user explicitly asks.
When they do, run `pnpm changelog:collect` and review the result.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and
the project uses [Semantic Versioning](https://semver.org/).

### Golden rules

- **Short and to the point.** One line per change. No filler.
- **Functional, not technical** — except in the Technical section.
- **Write for the reader of that section.** A public entry is read by end users;
  an admin entry by hub operators; a technical entry by developers.
- **Omit empty sections.** Only include a section when it has entries.

### File format

```markdown
### Public features

- Added: landing page shows the product flow.

### Admin features

- Changed: the FAQ search now matches article tags.

### Technical

- Extracted documentation search embedding sync into a shared helper.
```

### Writing each section

#### Public features & Admin features (functional)

- Describe **what changed for the person using it**, not how it was built.
- No code, file paths, function names, or table names.
- Prefix with a Keep a Changelog verb when it adds clarity: `Added`, `Changed`,
  `Fixed`, `Removed`, `Deprecated`, `Security`.

Good:

- `Changed: cars with a too-high depreciation cost are now rejected automatically.`
- `Added: admins can set a maximum accepted price per hub.`

Avoid:

- `Refactored runSimulationEngine to extract simulationCarIsCategoryBCandidate.`
  (technical — belongs in Technical, and too detailed)

#### Technical

- Here detail is welcome: noteworthy refactors, new dependencies, breaking
  internal changes.
- Call out **breaking changes** explicitly.
- **Do not** add entries that only announce a routine schema/Prisma migration.
  Mention a migration only when it is noteworthy: breaking, destructive,
  requires a data backfill, or needs operator action beyond a normal deploy.

### Versioning

- `MAJOR` — breaking change for users or integrators.
- `MINOR` — new backward-compatible feature.
- `PATCH` — backward-compatible bug fix.

Derive the entry from the change itself, not from the git log.

### Discord announcements

The notes stay English. When asked to announce a release to admins, use the
`release-announcements` skill (Dutch Discord post, not changelog).

## Commits

A branch is a series of small, focused commits that a reviewer reads one at a time, in order.

### Splitting a feature

Split along the architecture, in the order you build it. Skip the steps a change does not need; a small fix stays one commit.

1. Groundwork the rest depends on: feature flag, permissions, roles
2. Domain models, with their builders and domain tests
3. Storage: `schema.prisma`, the generated migration, mappers and repos, with storage tests
4. Actions and API routes, with their tests
5. Side effects and wiring into other features: emails, cron jobs, onboarding steps
6. Frontend, one commit per surface (admin pages, member page, volunteer area, dashboard card); messages go with the page that uses them
7. `docs:` the feature docs and the `unreleased/` release note

Example:

```
feat: add the native-infosessions feature flag
feat: add infosession host and admin permissions with a host role
feat: add the infosession and enrollment domain models
feat: store infosessions and enrollments
feat: add infosession management and enrollment actions and API
feat: send infosession lifecycle emails and add the post-import step
feat: run the car onboarding info session step on native infosessions
feat: add the infosessions admin pages
feat: add the member infosessions page
feat: let hosts manage their infosessions in the volunteer area
feat: show an infosessions card on the dashboard when the flag is on
fix: keep fixed bars in place when a menu locks scrolling
feat: send infosession reminders and follow-ups from an hourly cron
docs: document infosessions and add release notes
fix: keep a running infosession under my infosessions with its join link
```

### Rules

- One concern per commit. The subject says what it adds or changes, from the reader's side (`feat: store infosessions and enrollments`), not how (`feat: add files`, `wip`).
- Tests go in the commit with the code they test, not in a trailing `test:` commit.
- Each commit builds and passes its own tests, so the series can be reviewed and bisected commit by commit.
- Keep refactors out of feature commits. A refactor the feature needs goes first, as its own `refactor:` commit.
- An unrelated bug found on the way gets its own `fix:` commit, never folded into a feature commit.
- If you worked across layers at once, split the work when committing: stage by path, layer by layer, in the order above.
- Before the branch is pushed, fold a fix into the commit it belongs to (`git commit --fixup` + autosquash). After it is pushed or reviewed, add a new `fix:` commit at the end instead of rewriting history.
- A `fix:` commit after the feature gets a short body: what went wrong for the user and what happens now.
- Merge multi-commit pull requests with a merge commit, not a squash, so the series stays in history.

### Message format

Follow [Conventional Commits](https://www.conventionalcommits.org/).

```
<type>: <description>
```

### Types

- `feat:` — New feature
- `fix:` — Bug fix
- `refactor:` — Code change that neither fixes a bug nor adds a feature
- `docs:` — Documentation only
- `test:` — Adding or updating tests
- `chore:` — Maintenance (dependencies, config, etc.)

### Examples

```
feat: add user authentication
fix: prevent crash on empty input
refactor: extract validation logic to shared util
test: add missing tests for car search
chore: update dependencies
```

## Ready for Review

When the user asks to take a scoped implementation to a PR, use the `fully-self-driving` skill and own the work through Ready for Review. Keep an
explicitly requested draft in draft. When updating an existing PR, preserve its review state unless the user asks to change it. When the task is
exploratory or local-only, keep the work within that scope.

- Start independent work from current `origin/staging` in an isolated worktree. Continue an existing PR on its branch. Preserve unrelated work and
  follow the Commits section for focused commits and follow-up fixes.
- Verify the changed behavior at its normal entry point. For UI work, exercise the relevant roles, success path, and meaningful error or boundary
  states in a local browser. Capture screenshots with fictional data. Identify what was tested with fixtures, against a live service, or on a preview.
- Open a draft against `staging` with the PR template. Include a short ASCII diagram for a flow with important state, permission, or integration
  boundaries. Add screenshots for visible changes and check that they render on GitHub.
- Use the repository's `review-pr` skill to assess correctness and what can be cut. For changes to access control, external writes, or a
  cross-cutting workflow, ask one subagent for an independent review when available. Otherwise, review the same risks yourself and report that
  limitation. Resolve actionable findings and record any material decision the user makes.
- Check CI on the final PR commit. Fix failures within scope, verify the checks again, and mark a new PR ready when the evidence and required
  checks are complete. If an issue still blocks verification or requires a product decision, keep a new PR in draft and report the blocker.

## Unit Testing

Tests live in `tests/` mirroring the `app/` structure. Use Vitest.

### Test File Structure

```
tests/
├── actions/{entity}/*.spec.ts
├── api/{entity}/*.spec.ts
├── domain/*.spec.ts
├── storage/{entity}/*.spec.ts
└── builders/{entity}.builder.ts
```

### Builders

Use builders from `tests/builders/` for domain model instances:

```typescript
import { carBrand } from '../../builders/car-brand.builder';

const testBrand = carBrand({ name: 'Tesla' }); // Override only what you need
```

When adding an entity, create `tests/builders/{entity}.builder.ts`:

```typescript
export const example = (data: Partial<Example>) => {
  return {
    id: data.id || '550e8400-e29b-41d4-a716-446655440000',
    name: data.name || 'Default Name',
    createdAt: data.createdAt || new Date(),
    updatedAt: data.updatedAt || new Date(),
  };
};
```

### Mocking Pattern

Mock dependencies BEFORE importing the module under test:

```typescript
// 1. Mocks first
vi.mock('@/storage/car-brand/car-brand.create', () => ({
  dbCarBrandCreate: vi.fn(),
}));

// 2. Then imports
import { createCarBrand } from '@/actions/car-brand/create';
import { dbCarBrandCreate } from '@/storage/car-brand/car-brand.create';
```

Always clear mocks:

```typescript
afterEach(() => {
  vi.clearAllMocks();
});
```

### Layer-Specific Testing

#### Domain (`tests/domain/`)

Test Zod schemas directly. No mocking needed.

```typescript
it('fails when name is empty', () => {
  const result = carBrandSchema.safeParse({ id: 'x', code: 'audi', name: '' });
  expect(result.success).toBe(false);
});
```

#### Storage (`tests/storage/`)

Mock Prisma client and mappers. Verify correct calls.

```typescript
vi.mock('@/storage/utils', () => ({ getPrismaClient: vi.fn() }));
vi.mock('@/storage/car-brand/car-brand.mappers', () => ({
  carBrandToDbCarBrand: vi.fn(),
  dbCarBrandToDomain: vi.fn(),
}));
```

#### Actions (`tests/actions/`)

Mock storage layer. Test business logic only.

```typescript
vi.mock('@/storage/car-brand/car-brand.create', () => ({ dbCarBrandCreate: vi.fn() }));
```

#### API (`tests/api/`)

Mock actions. Test HTTP status codes and response shapes.

```typescript
vi.mock('@/actions/car-brand/create', () => ({ createCarBrand: vi.fn() }));

it('returns 201 when valid', async () => {
  vi.mocked(createCarBrand).mockResolvedValueOnce(mockCarBrand);
  const response = await POST(request);
  expect(response.status).toBe(201);
});
```

### Running Tests

```bash
pnpm vitest --no-watch
```

Do not run `pnpm test` directly — it enters watch mode and hangs.

### Key Principles

- Test only the function in scope, not underlying logic
- Mock direct dependencies in unit tests. Use fixture-backed integration tests when the behavior depends on an external contract or crosses layers.
- Cover distinct behaviors that can fail independently, such as ownership changes, validation boundaries, stale data and confirmed versus ambiguous
  writes. Prefer observable outcomes to exact copy, broad snapshots or implementation call order unless those details are part of the contract.
- Use `vi.mocked()` for type-safe mock configuration

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
