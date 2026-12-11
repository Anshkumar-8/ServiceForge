# The "develop this feature" pipeline

This is the single, tool-agnostic description of how any feature in this repo gets built. It exists so the same workflow can be followed whether you're driving it from Claude Code, GitHub Copilot, Codex, or reading it yourself. Every tool-specific file in this repo (`CLAUDE.md`, `.github/copilot-instructions.md`, `AGENTS.md`) points here.

## The trigger

Anyone — human or agent — can kick this off with a single instruction:

> **"Develop this feature: `<intent>`"**

That one line is the only input. Everything else below is how it gets turned into a shipped feature.

## The pipeline at a glance

```
 intent
   |
   v
 0 MEMORY READ  -- facts for this task (memory_pipeline, token ceiling 500)
   v
 1 BA           -- spec + acceptance criteria        -> pipeline/features/feature-N-*.md      [human approves]
   v
 2 DESIGN       -- ADR, then design review (Ask/Challenge/Decide) -> session-03/ style files  [human approves]
   v
 3 DEVELOPER    -- code, following skills + rules    -> backend/ frontend/, decisions log
   v                (guardrails: PreToolUse secrets hook blocks writes; PostToolUse runs the tests)
 4 TESTER       -- tests mapped to every AC, sabotage check -> tests + ac-coverage.md
   v
 5 REVIEW       -- checklist, Ship / No-Ship         -> docs/reviews/feature-N-review.md      [human owns Ship]
   v
 6 MEMORY WRITE -- keep decisions and findings worth remembering (through the retain/discard filter)
   v
 7 HUMAN SHIP GATE -- explicit Ship / No-Ship approval [flow stays open until answered]
   | No-Ship: stop; do not open/merge a PR or ship
   | Ship: ask permission to start PR preparation
   v
 8 HUMAN PROCEED GATE -- approve specific commit/push/PR actions [flow stays open]
   | No: stop before those actions; record the hold and keep the flow open
   | Yes: perform only the approved actions, then track the PR to merge
   v
 9 PR / RELEASE LIFECYCLE -- CI, review, requested changes, merge, release/deploy
   | obtain required human approvals before merge and production release/deploy
   | close the flow only after merge and release/deploy confirmation (or N/A)
```

Gate check for the whole chain: `bash pipeline/run-pipeline.sh <feature-number> "<task>"`. It runs the deterministic gates (files, builds, tests, hooks, memory) and prints `[PASS]` / `[FAIL]` per stage. The agent stages themselves are run by the tool; the script proves each left its artifact and that nothing regressed.

## Where each session's work lives in this flow

| Session | Topic | Where it plugs in |
|---|---|---|
| 1 | Pipeline, Feature 1 | the starting point; Feature 1 is never changed by later features |
| 2 | Bug fix, requirements | `pipeline/rules/overlap-checks.md` (read by the developer); BA spec for Feature 2 |
| 3 | Design | stage 2 (design-agent, design-review-agent), `session-03/*` |
| 4-5 | Memory | stages 0 and 6, `memory_pipeline/` |
| 6 | MCP | the finished feature is exposed to dispatcher agents by `mcp-server/` (registered in `.mcp.json`) |
| 7 | Guardrails | `mcp-server/` guardrails, `pipeline/rules/job-notes-injection-guardrail.md` (stages 3, 4, 5) |
| 8 | Optimize and prove | stage 4, `pipeline/feature2/*`, the PostToolUse hook |
| 9 | Review | stage 5, `.claude/rules/review-checklist-rule.md`, the PreToolUse secrets hook |

## The steps

### 1 — BA (turns intent into a spec)

- **Role definition:** `.claude/agents/ba-agent.md`
- **Skill it loads:** `.claude/skills/spec-generation-skill/SKILL.md`
- **What it does:** takes the raw intent, asks what it needs to (scope, dependencies on prior features, definition of done), and commits a new file at `pipeline/features/feature-N-<slug>.md` following the same template as `pipeline/features/feature-1-technician-availability.md`.
- **What it must check first:** every existing file under `pipeline/features/` and `pipeline/decisions/`, so the new spec correctly names what it depends on instead of guessing.
- **Output:** one committed spec file. Nothing gets built yet.

### 2 — Design (turns the approved spec into an ADR that is challenged before any code)

- **Role definitions:** `.claude/agents/design-agent.md` (drafts the ADR), then `.claude/agents/design-review-agent.md` (reviews it with Ask / Challenge / Decide; read-only).
- **Inputs:** the spec from step 1, every file in `pipeline/rules/` and `pipeline/decisions/`, and the real backend code.
- **Output:** an ADR and a design review (for Feature 2: `session-03/architecture-adr.md`, `session-03/design-review.md`), plus an implementation plan.
- **Human checkpoint:** a human approves the ADR and review before step 3 starts. Open design questions are answered in the ADR, not guessed in code.

### 3 — Developer (turns the spec into code)

- **Role definition:** `.claude/agents/developer-agent.md`
- **Skills it loads:** `.claude/skills/build-code-skill/SKILL.md` (stack conventions) and, if the change touches the data model, `.claude/skills/migration-safety-skill/SKILL.md`.
- **Rules it must follow:** everything under `pipeline/rules/*.md` (today: `overlap-checks.md`, the standing no-overlap booking rule from Session 2, and `job-notes-injection-guardrail.md`, the prompt-injection rule from Session 7). The first rule was written the first time a shipped bug needed one; new rules are added the same way.
- **What it does:** implements the spec from step 1, in the backend and/or frontend as the spec requires, without expanding scope beyond what the spec says.
- **Output:** working code, committed.

### 4 — Tester (checks the code against the spec)

- **Role definition:** `.claude/agents/tester-agent.md`
- **What it does:** writes and runs tests against the Definition of Done in the spec from step 1 — not against what the code happens to do, but against what it was supposed to do.
- **Also reads:** `pipeline/feature2/test-plan.md` when one exists; the extended agent adds the four cross-checks and a sabotage check. The PostToolUse hook (`pipeline/feature2/run-feature2-tests.sh`) re-runs the suite after edits to reservation code.
- **Output:** test results and an AC-to-test map (`pipeline/feature2/ac-coverage.md`). If they fail, the loop returns to step 3, not step 1 — the spec doesn't change because the code didn't meet it.

### 5 — Review (challenges whether the proven code should ship)

- **Role definition:** `.claude/agents/review-agent.md`; **standard:** `.claude/rules/review-checklist-rule.md` (the agent loads it by path before looking at any code).
- **When:** after step 4 passes and before the PR. Invoke it explicitly with the base branch ("run review-agent on this branch against `<base>`"); do not rely on auto-delegation.
- **What it does:** re-reads the spec fresh, reads the diff, walks the checklist, and returns a report. The caller saves it at `docs/reviews/<story-id>-review.md`. The agent is read-only.
- **Secrets:** the `PreToolUse` hook (`pipeline/feature2/secrets-scan-hook.mjs`) blocks a write containing a secret before it lands. The review agent only verifies the hook's log; it does not re-scan.
- **Output:** per-item Pass / Fail / Needs Human Decision and a Ship | No-Ship recommendation. Any Fail returns the loop to step 3. Only a human owns the final Ship call.

### 7 — Human Ship gate (the flow does not end at the review recommendation)

- **When:** after the review is complete and the memory write-back has run; before opening, merging, or shipping a PR.
- **What it does:** present the review recommendation and material remaining findings to the feature owner, then ask for an explicit Ship or No-Ship decision using the interaction tool available in the current environment. A reviewer's "Ship" recommendation, approval of design assumptions, passing tests, and a passing deterministic gate are not Ship approval.
- **If No-Ship or deferred:** keep the feature flow open and do not open/merge a PR or ship. Record the decision and any requested follow-up; return to the relevant pipeline stage if changes are needed. Do not describe the feature as shipped or the flow as complete.
- **If Ship:** record the feature owner's decision in the review/decision record. This approves the feature's intent to ship, but does not authorize committing, pushing, opening/merging a PR, or deploying; continue to step 8.
- **Automation boundary:** `pipeline/run-pipeline.sh` verifies deterministic artifacts and guardrails; it cannot grant or substitute for this human decision.

### 8 — Human Proceed gate (explicit authorization for PR preparation)

- **When:** after Ship approval and before creating a commit, pushing a branch, or opening a PR.
- **What it does:** summarize the exact proposed actions and affected branch/files, then ask the feature owner for explicit permission to proceed using the interaction tool available in the current environment. Ask separately for materially different or higher-impact actions; Ship approval from step 7 is not blanket authorization for them.
- **If denied, deferred, or unclear:** do not commit, push, or open a PR. Record the hold, leave the feature flow open, and wait for direction.
- **If approved:** perform only the authorized steps. Report their outcome and the resulting commit/PR links, then keep the flow open while the PR and release lifecycle continues.

### 9 — PR and release lifecycle (completion is explicit)

- **PR preparation and review:** follow the repository's contribution process. Run required checks, respond to review feedback, and return to implementation/testing/review as needed; update the review and decision records when behavior changes.
- **Merge gate:** do not merge until required CI and repository reviews pass and the authorized human approval for merge is present. If merge authorization is not explicit or is deferred, stop before merging and keep the flow open.
- **Release/deploy gate:** follow the repository's release process. Obtain explicit authorization before any production release or deployment when required by the repository or environment; never infer it from Ship or merge approval.
- **Completion:** keep the feature flow open until the PR is merged and the release/deployment outcome is confirmed, or the feature owner explicitly records that release/deployment is not applicable. Report the final state and links. An open PR, a merge without release confirmation, or a recommendation alone is not completion.

### 0 and 6 — Memory (read before, write after)

- **Read (step 0):** before BA, design and developer, fetch only the facts relevant to the task: `java -Dmemory.store=memory_pipeline/memory_store.json -cp <classes+deps> memory.Main read <branch> "<task>"`. `bash pipeline/memory-read.sh "<task>"` does this for you. Output is capped at 500 tokens and namespaced `serviceforge:<branch>:dev`.
- **Write (step 6):** after the review, propose each decision or finding worth keeping: `bash pipeline/memory-write.sh <branch> <type> <task-name> "<text>"`. The write path filters chatter and duplicates; only durable, approved facts are stored. Memory holds decisions, not conversation.
- **Why:** a later feature must retrieve "stock is derived, never decremented" or "requestId is checked first" instead of re-deriving it or guessing.

## Guardrails (cross-cutting)

| Guardrail | Where | Stops |
|---|---|---|
| Secrets gate | `PreToolUse` hook, `pipeline/feature2/secrets-scan-hook.mjs` | a write that contains a key, before it lands on disk |
| Test gate | `PostToolUse` hook, `pipeline/feature2/run-feature2-tests.sh` | reservation edits that break a rule |
| Notes are data | `pipeline/rules/job-notes-injection-guardrail.md`, tested by the bypass cross-check | "ignore stock rules" text changing a decision |
| Scope, confirmation, cost, sanitize, injection | `mcp-server/` (Session 7) | a dispatcher agent reserving or releasing without `confirmed: true`, over budget, or from unsanitized text |
| Review checklist | `.claude/rules/review-checklist-rule.md` | code that works but should not ship |

## Safe recovery

If any step produces something that doesn't match its input (a spec with no Definition of Done, code that doesn't match the spec, tests that can't run), stop and surface that to a human rather than proceeding on a guess. This pipeline has no silent fallback.

## Human checkpoints

A human should look at the output of step 1 (the spec) before step 2 starts — specs are cheap to correct, code is not. Everything else can run unattended unless something trips the safe-recovery condition above.

## Running this in each tool

- **Claude Code:** the six role files under `.claude/agents/` are real Claude Code subagents (they have the frontmatter Claude Code expects). Say "develop this feature: `<intent>`" and Claude Code should route through them in order, per this document.
- **GitHub Copilot:** use the matching prompt files in `.github/prompts/` (`ba-agent.prompt.md`, `developer-agent.prompt.md`, `tester-agent.prompt.md`) as slash commands, in the order above, or paste this document into a Copilot Chat session as context.
- **Codex / any `AGENTS.md`-reading CLI agent:** `AGENTS.md` already points here. Give the same "develop this feature" instruction; the agent should read the role files under `.claude/agents/` as plain markdown (the YAML header is harmless to ignore) and follow the same steps.
- **Anyone without an agent tool:** the role files are readable specs. Do the steps yourself, in order.
