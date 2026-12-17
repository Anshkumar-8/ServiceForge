# C3: steps to run it for real (prepared, not yet run)

Nothing below has been sent to GitHub. The token is not set in this shell (`GITHUB_PERSONAL_ACCESS_TOKEN` is empty) and `gh` is not installed.

## What is ready
| Deliverable | File | State |
|---|---|---|
| Root Copilot `plugin.json` | `plugin.json` | Written, valid JSON. Field names checked against the GitHub Copilot CLI plugin reference (legacy manifest format). Not yet installed in Copilot. Agent file renamed to `*.agent.md` as Copilot requires. |
| A1 journal | `session-01/journal.md` | Draft from repo facts; edit into your own words. |
| Draft PR and review | none | Needs the steps below. |

## Suggested PR (small diff, reviewable)
- Head: `mentor-fixes` (B3 server surface, B4 refund design and estimator, C3 files).
- Base: `migration/java21-react` (already on origin). A PR into `main` would show about 350 changed files from the migration, which is not reviewable.
- Draft: yes. Do not merge.

## Steps for you
1. Revoke the token you pasted in chat earlier. Create a fine-grained token with pull request read and write on `Anshkumar-8/ServiceForge` only.
2. In the shell that starts Claude Code: `export GITHUB_PERSONAL_ACCESS_TOKEN=...` (never write it into a file).
3. Commit and push this branch (ask me and I will do it): `git push -u origin mentor-fixes`.
4. Start with the plugin: `claude --plugin-dir ./plugins/review-tools`, then `/reload-plugins`.
5. Run `/review-tools:create-pr migration/java21-react docs/reviews/<review-report>.md`. The skill needs a review report whose last line is Ship or Ship-after-decision; run `review-agent` first if none exists for this change. Confirm the result is **draft** and copy the PR URL.
6. Ask for the review: invoke `pr-review-agent` with the PR number. It must create a pending review, add at least one inline comment that **starts with a checklist id** (for example `SEC-3.1: ...`), and submit it.
7. Verify on GitHub: the PR shows "Draft", one submitted review, and the inline comment text begins with the id. Put the three links in `docs/reviews/c3-evidence.md` and update the "Not done" row.

## Evidence to record afterwards
PR URL, review URL, inline-comment URL, the GitHub tool names that were actually exposed (they were unverified), and whether the skill appeared as `/review-tools:create-pr`.
