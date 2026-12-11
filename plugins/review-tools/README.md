# review-tools (Claude Code plugin, v0.1.0)

Two deliberate actions and one guard, packaged as one installable unit.

| Component | Path | What it does |
|---|---|---|
| Skill `create-pr` | `skills/create-pr/SKILL.md` | Opens a **draft** PR through the GitHub MCP server. Explicit invocation only (`/review-tools:create-pr <base> <review-report>`). Refuses on `No-Ship`. Asks for a "yes" before the call. Never merges or pushes. |
| Agent `pr-review-agent` | `agents/pr-review-agent.md` | Reviews a PR by number: fetch, create a pending review, anchor checklist-traced inline comments, submit once as `COMMENT`. Read tools plus two review tools only. |
| Skill `review-checklist` | `skills/review-checklist/SKILL.md` | The five-area checklist the agent judges against. ServiceForge-specific text; replace the items for another project. |
| Hook | `hooks/hooks.json`, `scripts/secrets-scan-hook.mjs` | PreToolUse on `Edit` and `Write`: blocks content that matches a secret pattern (exit 2). Logs to `.claude/hook-logs/` in the consuming project. |
| MCP | `.mcp.json` | The official GitHub MCP server. The token is read from `GITHUB_PERSONAL_ACCESS_TOKEN`; no value is stored in the plugin. |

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

## Limits
- `claude plugin validate` does not check that hook paths stay inside the plugin; `scripts/` is the only path used.
- The GitHub tool names in the allowlists follow the course deck. They are unverified until the server runs with a token.
- A PR cannot prove local evidence (for example the secrets-scan log), so the reviewer marks those items Needs Human Decision.
