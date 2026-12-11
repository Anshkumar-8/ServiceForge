# Optimization report — Feature 2 pipeline (Kata 1, Phase 6)

Scope: the factory (agents, skills, rules, entry docs), not the Parts Reservation code. Sizes were measured with `wc -c` on this branch.
Each item is written as **change -> because -> effect**. Only safe, provable changes were applied; the others are listed with the reason they were rejected or deferred.

## Measured baseline
| Artifact | Bytes | Loaded |
|---|---|---|
| `AGENTS.md` | 3,508 | every session (entry file) |
| `CLAUDE.md` (imports AGENTS.md) | 1,740 | every Claude Code session |
| `pipeline/orchestration.md` | 3,911 | when the pipeline runs |
| 5 agent files | 1,666 to 2,371 each | when that agent is invoked |
| 3 skills | about 2 KB each | on demand |
| `pipeline/rules/*.md` | 980 + new injection rule | by the developer agent |

## Applied optimizations

### O1 Quality: make the tester agent's check testable
- **Change:** in `.claude/agents/tester-agent.md`, replace the rhetorical criterion "would this suite have caught Feature 1's overlap issue?" with concrete steps: read the AC fresh from the spec (do not rely on earlier agents), read `pipeline/feature2/test-plan.md` when it exists, write tests whose names carry the AC id, report gaps instead of weakening assertions, and run a sabotage check.
- **Because:** the old wording asked the agent a question it cannot answer from its inputs, so each run could interpret it differently; and a subagent starts with blank memory, so it must be told where the ACs are.
- **Effect:** same input gives the same behaviour; every test traces to an AC; fewer silent green-checkmark suites.

### O2 Quality: fix an outdated claim that misroutes work
- **Change:** `CLAUDE.md` says the repo defines "three subagents" and lists three; the repo has five (`design-agent`, `design-review-agent` were added). Update the list.
- **Because:** the entry file is read first by every agent; a wrong count sends the orchestrator down a three-step path and hides the design steps.
- **Effect:** correct routing with no extra tokens (one line changed).

### O3 Efficiency: remove the example block that restates the pipeline in CLAUDE.md
- **Change:** delete the 4-line "Develop this feature -> ba-agent, then developer-agent, then tester-agent" example from `CLAUDE.md` and replace it with one sentence pointing to `pipeline/orchestration.md`.
- **Because:** `CLAUDE.md` is loaded every Claude Code session, and that example repeated the three-step order that `orchestration.md` owns (and had already drifted, see O2). `AGENTS.md` and `.github/copilot-instructions.md` only mention the pipeline once, so they were left alone.
- **Effect:** about 300 fewer always-on bytes and one place to keep the step order. The saving is small; the real gain is that the order cannot drift in two places.

## Rejected optimizations

### R1 Rejected: merge AGENTS.md and CLAUDE.md into one file
- **Idea:** one entry file would remove 3.5 KB of overlap.
- **Why rejected:** `AGENTS.md` is the tool-neutral file that Copilot and Codex read; `CLAUDE.md` only adds the Claude-specific wiring and already imports `AGENTS.md`. Merging would break the other tools and gain only a few hundred tokens.

### R2 Rejected: one shared "stop and flag" rule used by BA, developer and tester
- **Idea:** the three agents each say "if unclear, stop and flag it"; extract it as a shared skill (reuse lens).
- **Why rejected:** the wording differs on purpose (the BA flags assumptions in the spec, the developer flags scope conflicts, the tester flags an untestable AC). A shared skill would force one wording on three different decisions and add a file to load. The saving is one sentence per agent.

### R3 Rejected: delete design-agent and design-review-agent to "make the pipeline leaner"
- **Why rejected:** "fewer agents" is a vibe, not change -> because -> effect. They are used by the ADR step (Session 3) and nothing shows they cost tokens when idle (agents load on invoke only).

## Deferred (needs proof from Phase 8 first)
- Scope the injection rule so it loads only when a task touches reservations (it is read by the developer agent on every feature today). Not done before the tests prove the rule is still enforced.
- Reservation validation reuse: the critic and the reserve path share one availability calculation in the code (`availableOf`); extracting it as a skill is not needed because it is code, not instructions.

## How each applied change was checked
After each change: `cd backend && mvn test` (must stay green) and a read-through that the three entry files still point to `orchestration.md`. No behaviour of the feature code was changed by this report.
