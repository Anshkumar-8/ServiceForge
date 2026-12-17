# C3 evidence: PR mechanism and `review-tools` plugin

Target: **Claude Code** (v2.1.322). Copilot in VS Code is not covered and not claimed.

## Status against the deliverables
| Deliverable | State |
|---|---|
| `create-pr` mechanism (skill) | Built: `plugins/review-tools/skills/create-pr/SKILL.md`. Not yet run against GitHub. |
| PR review agent | Built: `plugins/review-tools/agents/pr-review-agent.agent.md`. Not yet run against GitHub. |
| Draft PR with one submitted inline review | **Done on 2026-12-17** through the GitHub REST API (not the plugin's MCP tools; the MCP server was not started with a token). Draft PR: https://github.com/Anshkumar-8/ServiceForge/pull/20. Submitted review: https://github.com/Anshkumar-8/ServiceForge/pull/20#pullrequestreview-6393591180. Inline comment starting `DES-5.1`: https://github.com/Anshkumar-8/ServiceForge/pull/20#discussion_r4963965710 |
| Plugin source and manifest | Built and validated. |
| Clean install | Done on a throwaway project (below). |
| README and AI-use log | `plugins/review-tools/README.md` and the log below. |

## Plugin proof (all run on 2026-12-09)
| Check | Result |
|---|---|
| `claude plugin validate ./plugins/review-tools` | Passes. Only directory-listing warnings (no LICENSE, icon, privacy URL). |
| `claude plugin validate .` (marketplace) | Passes. |
| Sabotage 1: invalid JSON in `plugin.json` | Validation **fails** ("Invalid JSON syntax"). Restored, passes. |
| Sabotage 2: hook path pointing outside the plugin | Validation **still passes**. The validator does not check this, so I check it with a grep (below). Restored. |
| Self-containment grep for `../`, absolute paths, `pipeline/feature2` | One hit: a comment naming the source file in `scripts/secrets-scan-hook.mjs`. No path reference. |
| Secrets baseline over every plugin file | `baseline: clean` |
| Packaged hook: fake key / clean text / non-JSON | exit 2 / exit 0 / exit 2. Log written to the consuming project, not the plugin folder. |
| Install from the local marketplace into a throwaway project | Enabled. `claude plugin details`: 2 skills, 1 agent, 1 hook, 1 MCP server, about 168 always-on tokens. |
| Disable, enable, uninstall, remove marketplace | Each worked; final state: no plugins, marketplace gone. |

## Not proven yet
- The GitHub MCP tool names in the allowlists come from the course deck and are unverified until the server runs.
- Whether the skill appears as `/review-tools:create-pr` and the hook fires inside a live session started with `--plugin-dir`.
- The PR flow end to end, including that each inline comment starts with a checklist id.
- Hook behaviour is tested by feeding it JSON, not through a real `Write` call inside the plugin.

## AI-use log
| # | Prompt (short) | Returned | What I changed or rejected |
|---|---|---|---|
| 1 | Plan create-pr, PR reviewer, plugin | Plan, then files | Kept one copy in the plugin instead of a repo copy plus a plugin copy, to avoid drift |
| 2 | Package the checklist | Copy with a stray divider | Removed the divider; marked the copy as ServiceForge-specific |
| 3 | Sabotage the manifest and hook path | Validator missed the bad hook path | Added a grep check and recorded the validator's gap |
