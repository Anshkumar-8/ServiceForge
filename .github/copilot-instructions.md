# Copilot instructions — ServiceForge

Read `AGENTS.md` at the repo root first — it is the tool-agnostic entry point every tool in this repo shares. This file only adds Copilot-specific pointers.

## The pipeline

Any "develop this feature: `<intent>`" request must go through the pipeline in `pipeline/orchestration.md` (memory read → BA → Design → Developer → Tester → Review → memory write). Do not jump straight to writing code for a new feature.

For human-facing features, the default scope includes a discoverable Angular experience plus its backend/API integration. The BA spec must define UI acceptance criteria, and design, implementation, and testing must cover the frontend end to end. API-only work requires explicit requester scope or documented feature-owner approval when no UI applies. A backend endpoint alone does not complete a user-facing feature. Follow `pipeline/orchestration.md`.

The workspace `.mcp.json` exposes the official GitHub MCP server for automated PR creation and review. It uses the IDE's GitHub OAuth authorization; approve the GitHub connection when VS Code prompts, rather than adding a token to the workspace config. Use `pull_request_read` only for reads, `pull_request_review_write` for review create/submit operations, and `add_comment_to_pending_review` for inline findings. Never send review-write methods such as `create` or `submit_pending` to the read tool. After posting, fetch the review and comments to verify them and report their GitHub links in the chat. If authenticated GitHub tools are unavailable, report the MCP/authentication blocker and keep the flow open.

At the start of each complete pipeline run, initialize its local/private evidence folder with `bash pipeline/start-run.sh <feature-number> <feature-slug>`, then follow the recording requirements in `pipeline/orchestration.md`. Never commit or push `pipeline/runs/`; the tracked templates are under `pipeline/run-evidence-template/`.

## Role definitions

The BA, Design, Design review, Developer, Tester and Review roles are defined in full under `.claude/agents/*.md`. They were written in Claude Code's subagent format (a small YAML header, then the role body) but the content is plain markdown — read and follow them the same way you'd follow any instruction file. Slash-command versions of the BA, Developer and Tester roles are in `.github/prompts/`; for the other roles read the agent file directly.

## Skills

Load `.claude/skills/build-code-skill/SKILL.md` before writing backend or frontend code — it has the package layout, DI style, REST conventions, and Angular conventions this repo expects. `.claude/skills/spec-generation-skill/SKILL.md` and `.claude/skills/migration-safety-skill/SKILL.md` apply to the BA role and to data-model changes respectively.

## Conventions to always respect

- No real database — mock/in-memory data only (`MockDataStore` on the backend).
- Constructor injection only on the backend; no HTTP calls inside Angular components, always through a service.
- Every feature has exactly one spec file under `pipeline/features/`, never merged with another feature's spec.
