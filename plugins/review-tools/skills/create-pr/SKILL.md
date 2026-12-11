---
name: create-pr
description: Opens a DRAFT pull request for the current branch through the GitHub MCP server, using the committed review report as the basis for the body. Invoke it explicitly (/review-tools:create-pr); it is never run automatically because it changes remote state.
disable-model-invocation: true
argument-hint: <base-branch> <path-to-review-report>
allowed-tools: Read, Grep, Glob, Bash(git status:*), Bash(git branch:*), Bash(git log:*), Bash(git diff:*), Bash(git remote:*), Bash(git rev-parse:*), mcp__github__create_pull_request, mcp__plugin_review-tools_github__create_pull_request
---

# create-pr: open a draft PR (a stage, not a template)

A PR body printed for someone to paste is not this stage. This stage is done only when the GitHub MCP tool
`create_pull_request` has returned a PR URL.

Arguments: `$ARGUMENTS` = `<base-branch> <review-report-path>`. If either is missing, ask for it. Do not guess the base.

## Steps (stop at the first failed check and say which one failed)
1. **Clean and pushed.** `git status --porcelain` must be empty, and `git status -sb` must show the branch is not
   ahead of its upstream. If the branch is not pushed, stop and tell the human to push it. This skill never pushes.
2. **Find owner and repo** from `git remote get-url origin`, and the head branch from `git branch --show-current`.
3. **Read the review report** at the given path. Take its last `Recommendation:` line.
   - `No-Ship`: stop. Do not open a PR. Report the findings that block it.
   - `Ship only after <person> decides <what>`: continue, and list each open decision under "Open items" in the body.
   - `Ship`: continue.
4. **Read the story** (the spec the report names) so the title says what the change does, not which files moved.
5. **Compose** a title under 72 characters and a body with these sections: Summary, Story, Review outcome (quote the
   recommendation line and the report path), Open items, How it was verified (only what the report says, never more).
   Never mention private notes folders, local logs, tokens or file contents that were not committed.
6. **Show the human the exact title, base, head and body, and wait for an explicit "yes" in the chat.** No yes, no call.
7. Call `create_pull_request` with owner, repo, `head`, `base`, `title`, `body` and **`draft: true`**.
8. Return the PR URL. If the call fails, report the error text and stop. Do not say a PR exists unless a URL came back.

## Never
- Merge, close, mark ready for review, push, force-push, or edit any file.
- Open a non-draft PR. Open more than one PR per invocation.
- Put anything that looks like a credential in the body.
