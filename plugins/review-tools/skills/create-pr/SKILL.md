---
name: create-pr
description: Opens a DRAFT pull request for the current branch through the GitHub MCP server, using the committed review report as the basis for the body. Invoke from the orchestration PR-creation stage after its gates pass.
argument-hint: <base-branch> <path-to-review-report>
allowed-tools: Read, Grep, Glob, Bash(git status:*), Bash(git branch:*), Bash(git log:*), Bash(git diff:*), Bash(git remote:*), Bash(git rev-parse:*), Bash(git add:*), Bash(git commit:*), Bash(git push:*), mcp__github__create_pull_request, mcp__plugin_review-tools_github__create_pull_request, mcp__github__pull_request_read, mcp__plugin_review-tools_github__pull_request_read
---

# create-pr: open a draft PR (a stage, not a template)

A PR body printed for someone to paste is not this stage. This stage is done only when the GitHub MCP tool
`create_pull_request` has returned a PR URL.

Arguments: `$ARGUMENTS` = `<base-branch> <review-report-path>`. The orchestration supplies these. If either is absent,
derive the base from the repository's configured default branch and the report from the feature number in the spec.
If either remains ambiguous, stop and report the blocker; do not ask the human to perform PR setup.

## Steps (stop at the first failed check and say which one failed)
1. **Scope and branch.** Inspect `git status --short`, staged and unstaged diffs, and the current branch. Preserve unrelated worktree changes; never stage them. Stage only files belonging to this feature/flow. Commit those changes using repository conventions if needed, then push the current branch with a normal non-force push. Do not ask the human to commit or push.
2. **Find owner and repo** from `git remote get-url origin`, and the head branch from `git branch --show-current`.
3. **Read the review report** at the given path. Take its last `Recommendation:` line.
   - `No-Ship`: stop. Do not open a PR. Report the findings that block it.
   - `Ship only after <person> decides <what>`: continue, and list each open decision under "Open items" in the body.
   - `Ship`: continue.
4. **Read the story** (the spec the report names) so the title says what the change does, not which files moved.
5. **Compose** a title under 72 characters and a body with these sections: Summary, Story, Review outcome (quote the
   recommendation line and the report path), Open items, How it was verified (only what the report says, never more).
   Never mention private notes folders, local logs, tokens or file contents that were not committed.
6. This skill is invoked only by the orchestration PR-creation stage after tester, pre-PR review and memory gates pass. That stage's initiating feature request authorizes opening the draft PR; do not ask for a second confirmation. The final human gate is the merge decision after PR review comments and checks are resolved.
7. Call `create_pull_request` with owner, repo, `head`, `base`, `title`, `body` and **`draft: true`**.
8. Use the PR read operation (`method: get`) to verify its number, URL, base and head. Return those details to the orchestration. If the call or verification fails, report the error text and stop. Do not say a PR exists unless a verified URL came back.

## Never
- Merge, close, mark ready for review, force-push, or edit files outside the scoped PR changes.
- Open a non-draft PR. Open more than one PR per invocation.
- Ask the human for a second confirmation when invoked by the orchestration.
- Fall back to asking the human to create the PR manually when GitHub authentication or tooling is unavailable; report the blocker instead.
- Put anything that looks like a credential in the body.
