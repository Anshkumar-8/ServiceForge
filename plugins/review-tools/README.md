# review-tools (Claude Code plugin, v0.1.0)

Two deliberate actions and one guard, packaged as one installable unit.

| Component | Path | What it does |
|---|---|---|
| Skill `create-pr` | `skills/create-pr/SKILL.md` | Opens and verifies a **draft** PR through the GitHub MCP server when invoked by orchestration after its gates pass. Refuses on `No-Ship`. Never merges or pushes. |
| Agent `pr-review-agent` | `agents/pr-review-agent.agent.md` | Invoked by orchestration to review a PR by number: read with `pull_request_read`, create/submit with `pull_request_review_write`, anchor checklist-traced inline comments with `add_comment_to_pending_review`, then verify and return GitHub links. |
| Skill `review-checklist` | `skills/review-checklist/SKILL.md` | The five-area checklist the agent judges against. ServiceForge-specific text; replace the items for another project. |
| Hook | `hooks/hooks.json`, `scripts/secrets-scan-hook.mjs` | PreToolUse on `Edit` and `Write`: blocks content that matches a secret pattern (exit 2). Logs to `.claude/hook-logs/` in the consuming project. |
| MCP | `.mcp.json` | The official GitHub MCP server. Claude Code reads the token from `GITHUB_PERSONAL_ACCESS_TOKEN`; no value is stored in the plugin. Copilot uses the workspace-root `.mcp.json` and the IDE's GitHub OAuth authorization. |

## Inspect before you install
This plugin runs a hook command on every file write and starts a remote MCP connection. Read
`hooks/hooks.json`, `scripts/secrets-scan-hook.mjs` and `.mcp.json` first. The hook only reads the text about to be
written and appends one log line; it makes no network call.

## Install (Claude Code)
```
/plugin marketplace add Anshkumar-8/ServiceForge
/plugin install review-tools@serviceforge-tools
```
Local development: `claude --plugin-dir ./plugins/review-tools`, then `/reload-plugins` after each edit.
Validate with `claude plugin validate ./plugins/review-tools`.

## Needs from you
- `GITHUB_PERSONAL_ACCESS_TOKEN` in your environment, with pull request read and write on the target repository.
- Only Claude Code is tested. The Copilot (VS Code) layout is different and is not covered here.
- Orchestration owns invocation of PR creation and review. For Copilot, complete IDE GitHub OAuth authorization if prompted; browser sign-in alone does not prove that the MCP server is authenticated.
- In VS Code Copilot, the workspace-root `.mcp.json` connects to the official remote GitHub MCP server without a static token header. Complete the IDE's GitHub authorization prompt, then reload/reconnect the workspace MCP server.

## Limits
- `claude plugin validate` does not check that hook paths stay inside the plugin; `scripts/` is the only path used.
- The GitHub tool names in the allowlists must match the connected GitHub MCP server's exposed tools.
- PR reads and review writes are separate operations. Never route `create` or `submit_pending` through `pull_request_read`.
- The orchestration response must include the verified PR URL, review URL and direct links to any posted inline comments.
- A PR cannot prove local evidence (for example the secrets-scan log), so the reviewer marks those items Needs Human Decision.
