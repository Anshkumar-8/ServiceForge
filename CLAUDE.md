# CLAUDE.md — ServiceForge (Claude Code)

@AGENTS.md

The above import brings in the tool-agnostic project rules. Everything below is Claude-Code-specific.

## Subagents

This repo defines six subagents under `.claude/agents/`. The pipeline steps in `pipeline/orchestration.md` are `ba-agent`, `developer-agent`, `tester-agent` and, before any PR, `review-agent`; the design steps are `design-agent` and `design-review-agent`.

- `ba-agent` — turns a feature intent into a committed spec under `pipeline/features/`.
- `design-agent` — drafts an ADR from a committed spec.
- `design-review-agent` — reviews the ADR against the spec and code (read-only).
- `developer-agent` — implements a committed spec into working code, loading the relevant skills and rules.
- `tester-agent` — writes and runs tests against a spec's Definition of Done (and a feature's `test-plan.md` when one exists).

- `review-agent` — read-only reviewer. Loads `.claude/rules/review-checklist-rule.md` by path, re-reads the spec, and returns a Pass / Fail / Needs Human Decision report ending in Ship or No-Ship. Invoke it explicitly; it is never auto-delegated.

"Develop this feature: <intent>" goes through `pipeline/orchestration.md`, not straight to code.

## Code-review standard

The project's code-review standard is **`.claude/rules/review-checklist-rule.md`** (five areas: AC verification, quality, security, compliance, design alignment). Any review of generated code is judged against that file and nothing else. Reports go to `docs/reviews/<story-id>-review.md`. A `PreToolUse` hook (`pipeline/feature2/secrets-scan-hook.mjs`) blocks writes that contain a secret; its log is the evidence for checklist item SEC-3.1.

## Skills

Skills live under `.claude/skills/<skill-name>/SKILL.md` (standard Claude Agent Skills format) and are loaded automatically when relevant:

- `build-code-skill` — backend + frontend stack conventions for this repo.
- `spec-generation-skill` — how the BA agent turns intent into a feature spec.
- `migration-safety-skill` — how to evolve the mock data model without breaking existing consumers (there is no real database, but the same discipline applies to the in-memory model).

## Memory note for this repo

Feature-by-feature decisions (the facts a later feature may need to retrieve) are logged under `pipeline/decisions/`, one file per feature — starting with `pipeline/decisions/feature-1-decisions.md`. Do not rely on conversation history alone to carry these facts forward; they are committed here specifically so they can be retrieved on demand instead of kept in context permanently.

## Modernization (reverse engineering and target design)

Reverse engineering (E1) and target design (E2) of the frozen legacy checkpoint (git tag `legacy-frozen-v1`) are run interactively, phase by phase, using the agents and skills below. The contract, artifact paths, gates and the validator RESULT line are in **`modernization/README.md`**; read it first.

- Producers: `code-inventory-agent`, `code-analysis-agent`, `extraction-agent`, `synthesis-agent`, `test-agent`, `architecture-agent`, `modernization-planner`, `feature-test-agent`. Validators (read-only): `domain-validator`, `feature-validator`, `arch-reviewer`, `design-validator`.
- Skills: `re-*` (E1) and `e2-*` (E2) under `.claude/skills/`. Deterministic Step 0 tools: `scripts/re/` (run `npm ci` there once).
- No agent writes `APPROVED`; a person signs each gate file. The legacy source is never edited by these agents.
