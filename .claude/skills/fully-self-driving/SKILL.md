---
name: fully-self-driving
description: >-
  Take one or more tickets or a short implementation spec through a pull request
  against staging. Work in isolation, verify the flow, prepare the PR evidence,
  address review findings, and check CI on the final commit. Use when the user
  asks to implement and open a PR or explicitly invokes this skill.
---

# Fully self-driving

Start with the requested behavior and deliver one PR unless the user asks for independent PRs. When the user invokes this workflow, continue from
implementation through Ready for Review. An explicit request for a draft keeps a new PR in draft. Preserve the review state when updating an
existing PR unless the user asks to change it. Follow the Commits and Ready for Review sections of `AGENTS.md`.

## Start from the right branch

Check the working tree and fetch staging:

```bash
git status --short --branch
git fetch origin staging
```

For an independent PR, leave the original checkout alone and create a linked worktree from `origin/staging`. For example:

```bash
git worktree add -b feat/short-name ../degage-feat-short-name origin/staging
```

From an up-to-date staging checkout, `pnpm worktree:new -- feat/short-name` also sets up dependencies, an isolated database, and a dedicated
port. For a manually created worktree that needs the app, install dependencies and prepare a local `.env` as described in
[local development](../../../docs/en/local-development.md). Initialize its database and port before starting the server:

```bash
pnpm worktree:init
pnpm db:start && pnpm db:migrate && pnpm db:seed && pnpm db:seed-dev-account
pnpm dev
```

This applies existing migrations to the worktree database. Follow `AGENTS.md` for newly generated migrations.

When updating an existing PR, use its branch and preserve unrelated edits. Ask only if overlapping edits or a conflicting Git operation
prevent a safe continuation.

## Set scope and implement

Read a linked GitHub ticket with `gh issue view "$issue_url"` and check any discussion that supplies a decision. A short spec in chat is enough.
Newer user instructions take precedence.
State the outcome, any material assumption, and how you will verify it. Resolve routine and reversible details with the existing product
patterns. Ask when plausible interpretations would change the product materially or an action requires authorization. Continue independent
work while waiting.

Reuse the existing data model, UI components, and integration paths where they fit. Follow the repository's layering and make focused
conventional commits with their tests. Include a concise unreleased note and update affected docs. For multiple tickets, keep each ticket's
commits together in the requested order.

## Verify the changed behavior

- Exercise visible and interactive changes in the running local app, using the relevant roles. Cover the successful path and the error or
  boundary most likely to matter. Use isolated fixture data for repeatable writes and screenshots.
- For an external integration, use read-only inspection where the user and environment allow it. Use fixtures for state-changing coverage
  unless a specific live test and its cleanup are authorized. Distinguish an upstream contract you observed from behavior simulated in a
  fixture, and verify any authorized cleanup.
- Run the relevant tests and local checks. For application changes this normally includes formatting, lint, Vitest, and a build when the
  environment supports it. For documentation-only changes, run formatting and `pnpm validate-docs`. Report anything that could not be verified
  locally.
- Capture the visible result during the browser run. Use fictional names and data, and check the whole screenshot for personal data,
  credentials, and identifiers. Attach images to the PR using an approved location that reviewers can access. Verify the images render.

Use the checks that fit the change. For an application change, the standard commands are:

```bash
pnpm lint
pnpm format
pnpm vitest --no-watch
pnpm build
```

## Open the draft and review

Before the first push of a new branch, check that it includes the latest staging:

```bash
git fetch origin staging
git merge-base --is-ancestor origin/staging HEAD || git rebase origin/staging
```

Rerun checks affected by the update. For a published branch, follow the commit rules in `AGENTS.md` and preserve reviewed history unless the
user directs a rebase.

For new work, write the PR body from the repository template, then open a draft. For an existing PR, update its evidence in place.

```bash
git push -u origin HEAD
gh pr create --draft --base staging --title "$pr_title" --body-file "$pr_body_file"
```

Explain what changes and any consequence a reviewer needs to know. When the change has a meaningful flow, show a small ASCII diagram at the
boundary where the behavior changes. Include screenshots for visible changes and state the actual verification in the description.

Apply the repository's `review-pr` skill to the current PR head. For changes that affect access control, write to an external system, or change a
cross-cutting workflow, ask one subagent for an independent review when available. Otherwise, review the same risks yourself and report that
limitation. Address concrete findings and simplify code or tests that carry no distinct behavior. Keep safeguards that protect against real
failure modes. Follow up with targeted review when a fix meaningfully changes the behavior.

## Finish on the verified commit

Push fixes as focused follow-up commits. Check that the PR description and images still match the latest change. Diagnose CI failures. Fix in-scope failures and verify the resulting head. Report a concrete blocker if a required check or product decision
remains unresolved, and keep a new PR in draft in that case.

Watch the current PR checks with `gh pr checks "$pr_number" --watch`. When a new PR meets the Ready for Review criteria, use
`gh pr ready "$pr_number"` unless the user requested a draft. Report the PR URL, what was verified, and any remaining limitation. Merging and
deployment follow their own authorization.
