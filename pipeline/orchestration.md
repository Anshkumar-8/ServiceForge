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
 5 REVIEW       -- checklist, Ship / No-Ship         -> docs/reviews/feature-N-review.md      [recommendation, not approval]
   v
 6 MEMORY WRITE -- keep decisions and findings worth remembering (through the retain/discard filter)
   v
 7 CREATE PR    -- commit feature changes, push branch, open PR [agent-owned]
   v
 8 REVIEW PR    -- review the PR diff, post actionable review comments, fix and re-review
   v
 9 HUMAN MERGE GATE -- only after all review comments/checks are resolved
   | No/deferred: keep PR and flow open
   | Yes: merge to main, verify merge, then close the feature flow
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
- **Output:** per-item Pass / Fail / Needs Human Decision and a Ship | No-Ship recommendation. Any Fail returns the loop to step 3. This pre-PR recommendation is not a request for a separate Ship approval; the only human checkpoint in the PR lifecycle is the final merge gate.

### 7 — Create the PR (agent-owned)

- **When:** after tester, pre-PR review and memory write-back pass.
- **What it does:** prepare the feature branch with only the intended feature changes, commit using repository conventions, push it, and open a PR against the repository's designated base branch. Use the repository's PR tooling when available; include a concise summary, test results and links to the spec/review artifacts.
- **Human approval:** do not ask for a separate Ship or proceed approval to create the PR. The feature owner's final human checkpoint is step 9, after PR review comments and required checks are resolved.
- **If blocked:** if credentials, permissions, a suitable base branch, or required PR tooling are unavailable, leave the feature flow open and report exactly what is needed. Do not claim a PR was created.

### 8 — Review the PR and resolve comments (agent-owned)

- **What it does:** inspect the actual PR diff and checks against the feature spec, review checklist and repository rules. Post actionable findings as PR review comments on the relevant changed lines (not only in a local report). If no findings remain, submit the appropriate approval/review outcome using available GitHub tooling.
- **Resolution loop:** address each actionable comment with the smallest safe change, add/push the fix, rerun relevant tests and checks, and re-review the updated PR diff. Reply to or resolve each review thread only after its concern is demonstrably addressed. Repeat until all required checks pass and no blocking comments remain.
- **Review tooling unavailable:** if the current environment cannot publish review comments or submit the review outcome, keep the flow open and report the blocker; do not treat a local-only review as completed PR review.
- **No human checkpoint here:** do not ask the feature owner to approve PR creation or review completion. Keep the PR open until the review loop is complete, then proceed to step 9.

### 9 — Final human merge gate and completion

- **When:** only after the PR review loop is complete, all review comments are resolved, and required CI/checks pass.
- **What it does:** summarize the PR link, review outcome, resolved comments and checks, then ask the feature owner for the final explicit decision: authorize merge to `main` or defer/decline. The human may give that approval in GitHub or by directly instructing the agent to merge.
- **If deferred or declined:** do not merge. Leave the PR open, record the hold, and keep the feature flow open.
- **If approved:** merge the PR to `main` using the repository's merge policy, then verify the PR is merged and the resulting commit is on `main`. If merge fails, report the blocker and keep the flow open; never claim completion based only on approval.
- **Completion:** close the feature flow only after merge is verified. Release/deployment is not implied by merge and, if applicable, follows the repository's separate release process; do not add another human checkpoint to this feature flow for it.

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
