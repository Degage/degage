---
name: review-pr
description: Review a GitHub pull request for correctness, security and privacy, or turn review findings into a short, plain-English GitHub comment with examples and fixes.
---

# Review a pull request

## Check the change

- Read the PR, requirements, repository instructions, and discussion. Use the current PR head and its actual base branch. Review changes in
  commit order when that helps explain the flow.
- Trace a realistic action through the app and any external dependency. Check relevant roles, permissions, feature flags, personal data,
  validation, failed operations, retries, and concurrent updates. Include the normal path and boundaries a user can actually reach.
- Check the evidence in the PR and CI for the reviewed head. Reproduce relevant findings with focused tests or fixtures. State which outcomes
  were reproduced and which are inferred. Obtain authorization before testing against live data that would be changed.
- Ask what distinct failure each changed test catches. Prefer a small test at the boundary where a regression matters. Keep permissions, stale
  state, and mutation confirmation coverage. Flag duplicate assertions and abstractions that carry no separate behavior.

## Write the review

Lead with issues introduced by the PR that matter to users. Consider launch stage, existing data and likely use. Separate optional architecture ideas from bugs. If nothing actionable remains, say so.

Use plain English for non-native speakers. Skip severity labels. Give each finding one short example and one practical fix. Link the relevant words to the exact lines at the reviewed commit.

| Example                                                                      | Fix                                           |
| ---------------------------------------------------------------------------- | --------------------------------------------- |
| A session starts at 19:00. At 19:05, Jan can no longer see the meeting link. | Keep the link visible until the session ends. |

## Comment on GitHub

Report findings to the requester unless the user asks to post them on GitHub. Before posting, recheck the latest code and discussion. Omit resolved issues and respect the user's shortlist. Use one non-blocking conversation comment by default. Keep architecture follow-ups separate, using **Example** and **Suggestion**. Verify the comment and return its link.
