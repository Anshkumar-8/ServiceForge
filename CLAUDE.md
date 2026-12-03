# CLAUDE.md — ServiceForge (Claude Code)

@AGENTS.md

The above import brings in the tool-agnostic project rules. Everything below is Claude-Code-specific.

## Subagents

This repo defines five subagents under `.claude/agents/`. The three pipeline steps in `pipeline/orchestration.md` are `ba-agent`, `developer-agent` and `tester-agent`; the design steps are `design-agent` and `design-review-agent`.

- `ba-agent` — turns a feature intent into a committed spec under `pipeline/features/`.
- `design-agent` — drafts an ADR from a committed spec.
- `design-review-agent` — reviews the ADR against the spec and code (read-only).
- `developer-agent` — implements a committed spec into working code, loading the relevant skills and rules.
- `tester-agent` — writes and runs tests against a spec's Definition of Done (and a feature's `test-plan.md` when one exists).

"Develop this feature: <intent>" goes through `pipeline/orchestration.md`, not straight to code.

## Skills

Skills live under `.claude/skills/<skill-name>/SKILL.md` (standard Claude Agent Skills format) and are loaded automatically when relevant:

- `build-code-skill` — backend + frontend stack conventions for this repo.
- `spec-generation-skill` — how the BA agent turns intent into a feature spec.
- `migration-safety-skill` — how to evolve the mock data model without breaking existing consumers (there is no real database, but the same discipline applies to the in-memory model).

## Memory note for this repo

Feature-by-feature decisions (the facts a later feature may need to retrieve) are logged under `pipeline/decisions/`, one file per feature — starting with `pipeline/decisions/feature-1-decisions.md`. Do not rely on conversation history alone to carry these facts forward; they are committed here specifically so they can be retrieved on demand instead of kept in context permanently.
