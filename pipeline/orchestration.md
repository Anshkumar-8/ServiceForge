# The "develop this feature" pipeline

This is the single, tool-agnostic description of how any feature in this repo gets built. It exists so the same workflow can be followed whether you're driving it from Claude Code, GitHub Copilot, Codex, or reading it yourself. Every tool-specific file in this repo (`CLAUDE.md`, `.github/copilot-instructions.md`, `AGENTS.md`) points here.

## The trigger

Anyone — human or agent — can kick this off with a single instruction:

> **"Develop this feature: `<intent>`"**

That one line is the only input. Everything else below is how it gets turned into a shipped feature.

## User-facing feature default

For any feature used by a dispatcher, technician, customer, or other human actor, the default deliverable includes a working, discoverable Angular frontend experience as well as any required backend/API changes. The BA must include frontend behavior and UI acceptance criteria in the spec; the design, developer, tester, and review stages must cover the end-to-end UI-to-API path. A backend endpoint alone does not complete a user-facing feature.

API-only or otherwise non-UI work is allowed when the requester explicitly asks for it, or when the BA explains why the feature has no human-facing interaction and the feature owner approves that scope at the spec checkpoint. Record the exception and its approval in the spec and run evidence. Do not silently classify a user-facing request as backend-only or put the frontend out of scope merely for convenience.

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
 7 CREATE PR    -- commit feature changes, push branch, open PR via GitHub integration [agent-owned]
   v
 8 REVIEW PR    -- review the PR diff, post actionable review comments, fix and re-review
   v
 9 HUMAN MERGE GATE -- only after all review comments/checks are resolved
   | No/deferred: keep PR and flow open
   | Yes: merge to main, verify merge, then close the feature flow
```

Gate check for the whole chain: `bash pipeline/run-pipeline.sh <feature-number> "<task>"`. It runs the deterministic gates (files, builds, tests, hooks, memory) and prints `[PASS]` / `[FAIL]` per stage. The agent stages themselves are run by the tool; the script proves each left its artifact and that nothing regressed.

## Per-run evidence (local and private)

At the start of every complete pipeline run, initialize a local evidence folder:
`bash pipeline/start-run.sh <feature-number> <feature-slug>`. The script copies the tracked templates from
`pipeline/run-evidence-template/` into `pipeline/runs/feature-<number>-<slug>/<run-id>/` and prints the path.
Record evidence there as each stage occurs; do not wait until the end to reconstruct it.

- `manifest.md` tracks run identity, branch, timestamps, current stage and final status.
- `stage-log.md` records stage status, agent/role invoked, key actions, artifacts, test/check results and resume point.
- `memory.md` records the memory query/branch, token ceiling and the token count reported by the memory tool, plus returned reference IDs and write outcomes. Do not copy full memory contents; if a count is not reported, mark it "not reported" rather than estimating.
- `approvals.md` records each human checkpoint, exact decision (approved / changes requested / deferred), timestamp, scope and a short quote or faithful summary of the approval. Never infer approval from silence.
- `pull-request.md` records PR metadata, review URL, direct links to inline comments, check state, resolution commits, merge authorization and verified merge commit.

These are operational evidence, not chain-of-thought. Record observable actions, decisions, outputs and links; never private reasoning, credentials, access tokens, or unnecessary personal data. The per-run folder is ignored by Git and must not be committed or pushed. The orchestration response should surface a concise run summary and links to the locally stored record, while GitHub PR/review links remain shareable. If a run stops, update the manifest and stage log with the blocker and exact resume point.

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
- **User-facing scope:** unless the requester explicitly asks for API-only/non-UI work, specify the user-visible screen or interaction, where it is discoverable in the app, UI behavior and states (loading, empty, error, success as applicable), and frontend acceptance criteria with observable outcomes. Include required backend/API behavior, accessibility expectations, and frontend test expectations. If no UI applies, state why and get explicit feature-owner approval before design.
- **Output:** one committed spec file. Nothing gets built yet.
- **Run evidence:** record the spec path, BA agent invocation, questions/answers that changed scope, and the human's spec approval in this run's stage log and approvals file.

### 2 — Design (turns the approved spec into an ADR that is challenged before any code)

- **Role definitions:** `.claude/agents/design-agent.md` (drafts the ADR), then `.claude/agents/design-review-agent.md` (reviews it with Ask / Challenge / Decide; read-only).
- **Inputs:** the spec from step 1, every file in `pipeline/rules/` and `pipeline/decisions/`, and the real backend code.
- **User experience:** for user-facing work, include the screen/interaction, navigation or discoverability, component/service boundaries, UI states, accessibility and end-to-end data flow in the design. Keep the frontend aligned with the approved acceptance criteria.
- **Output:** an ADR and a design review (for Feature 2: `session-03/architecture-adr.md`, `session-03/design-review.md`), plus an implementation plan.
- **Human checkpoint:** a human approves the ADR and review before step 3 starts. Open design questions are answered in the ADR, not guessed in code.
- **Run evidence:** record the ADR/design-review paths, design agent invocations, resolved questions, and explicit human decision before proceeding.

### 3 — Developer (turns the spec into code)

- **Role definition:** `.claude/agents/developer-agent.md`
- **Skills it loads:** `.claude/skills/build-code-skill/SKILL.md` (stack conventions) and, if the change touches the data model, `.claude/skills/migration-safety-skill/SKILL.md`.
- **Rules it must follow:** everything under `pipeline/rules/*.md` (today: `overlap-checks.md`, the standing no-overlap booking rule from Session 2, and `job-notes-injection-guardrail.md`, the prompt-injection rule from Session 7). The first rule was written the first time a shipped bug needed one; new rules are added the same way.
- **What it does:** implements the spec from step 1. For user-facing work this includes the Angular UI and the service-mediated backend/API integration; complete the visible interaction rather than shipping only its API. API-only work is implemented only under the approved exception above.
- **Output:** working code, committed.
- **Run evidence:** record the changed paths, commit(s), applicable skills/rules, and any guardrail outcomes; do not store credentials or full private prompts.

### 4 — Tester (checks the code against the spec)

- **Role definition:** `.claude/agents/tester-agent.md`
- **What it does:** writes and runs tests against the Definition of Done in the spec from step 1 — not against what the code happens to do, but against what it was supposed to do. For user-facing work, verify the Angular UI and its service/API integration with frontend tests and a frontend build, in addition to backend tests where applicable. If the repo cannot support a required UI test, record the gap explicitly instead of treating a backend-only test as proof of the UI.
- **Also reads:** `pipeline/feature2/test-plan.md` when one exists; the extended agent adds the four cross-checks and a sabotage check. The PostToolUse hook (`pipeline/feature2/run-feature2-tests.sh`) re-runs the suite after edits to reservation code.
- **Output:** test results and an AC-to-test map (`pipeline/feature2/ac-coverage.md`). If they fail, the loop returns to step 3, not step 1 — the spec doesn't change because the code didn't meet it.
- **Frontend validation:** run the frontend test/build commands required by the spec and report their exact outcome. A green backend suite does not establish that the feature is present or working in the app.
- **Run evidence:** record exact test/build commands, pass/fail counts and output artifact paths. Link the reports; avoid copying excessive raw logs.

### 5 — Review (challenges whether the proven code should ship)

- **Role definition:** `.claude/agents/review-agent.md`; **standard:** `.claude/rules/review-checklist-rule.md` (the agent loads it by path before looking at any code).
- **When:** after step 4 passes and before the PR. Invoke it explicitly with the base branch ("run review-agent on this branch against `<base>`"); do not rely on auto-delegation.
- **What it does:** re-reads the spec fresh, reads the diff, walks the checklist, and returns a report. The caller saves it at `docs/reviews/<story-id>-review.md`. The agent is read-only.
- **Secrets:** the `PreToolUse` hook (`pipeline/feature2/secrets-scan-hook.mjs`) blocks a write containing a secret before it lands. The review agent only verifies the hook's log; it does not re-scan.
- **Output:** per-item Pass / Fail / Needs Human Decision and a Ship | No-Ship recommendation. Any Fail returns the loop to step 3. This pre-PR recommendation is not a request for a separate Ship approval; the only human checkpoint in the PR lifecycle is the final merge gate.
- **Run evidence:** record reviewer invocation, report path, recommendation and unresolved items.

### 7 — Create the PR (agent-owned)

- **When:** after tester, pre-PR review and memory write-back pass.
- **Preflight:** verify the configured GitHub integration exposes authenticated pull-request create, read, review-write, and merge operations for this repository. In VS Code Copilot, the workspace `.mcp.json` uses the official GitHub MCP endpoint and IDE-managed OAuth; the Claude Code plugin uses `GITHUB_PERSONAL_ACCESS_TOKEN` from its runtime environment. Never print, request, or copy a token. Browser sign-in must be completed through the IDE's MCP authentication flow before using the server.
- **What it does:** prepare the feature branch with only the intended feature changes, commit using repository conventions, push it, and open a draft PR against the repository's designated base branch using the GitHub create-PR integration. Include a concise summary, test results and links to the spec/review artifacts. Confirm creation by retrieving the PR and recording its URL and number.
- **Invocation:** automatically invoke the repository's `create-pr` skill as part of this stage. The initiating feature request authorizes this workflow to create and open the PR; do not pause for a second "yes", ask the user to click GitHub, or provide manual PR creation as the normal fallback. The `create-pr` skill must follow this orchestration contract.
- **If blocked:** if authentication, permissions, the base branch, or a required GitHub write operation is unavailable, stop at this stage, keep the flow open, and report the exact integration/tool error. Do not pretend browser login is API authentication, expose or solicit credentials, ask the user to create the PR manually, or claim a PR was created.
- **Run evidence:** record the verified PR number, URL, base/head and commit in `pull-request.md`; include the local run-record path in the response.

### 8 — Review the PR and resolve comments (agent-owned)

- **Trigger:** reaching this stage automatically invokes the repository's `pr-review-agent` for the newly created PR; no separate user request or approval is needed. In a runtime with named subagents, invoke that agent with the PR number and repository. In a runtime without registered subagents, the orchestration owner executes the same agent protocol directly from `plugins/review-tools/agents/pr-review-agent.md` and its preloaded checklist. The agent's "explicitly invoked" requirement means invocation by this orchestration stage is sufficient; it must never be treated as a reason to pause.
- **Tool routing:** use GitHub `pull_request_read` only for `get`, `get_files`, `get_diff`, `get_reviews`, and `get_review_comments`. Create the review with `pull_request_review_write` (`method: create`), add each inline finding with `add_comment_to_pending_review`, then submit with `pull_request_review_write` (`method: submit_pending`, `event: COMMENT`). Never send `create` or `submit_pending` to `pull_request_read`. If any write fails, stop and report the exact error; do not claim comments were posted.
- **What it does:** fetch the PR metadata, files and diff through GitHub, apply the packaged review checklist, create and submit one coherent review, and anchor each actionable finding as an inline PR review comment. Do not substitute a local-only review or ask the user to post comments.
- **Visible result:** after submission, re-fetch the PR reviews and review comments and verify the submitted review and each intended inline comment exist. Return the PR URL, review URL, and a direct GitHub link for every posted inline comment in the orchestration response. If the review has no inline findings, say so explicitly and return the submitted review URL. Never report success based solely on a successful tool call without this read-back verification.
- **Run evidence:** record the reviewer role, review recommendation, verified review/comment links, check status, and each resolution commit in `pull-request.md` and `stage-log.md`.
- **Resolution loop:** for each actionable review finding, make the smallest safe code change, add and push the fix, rerun relevant tests and required checks, and invoke `pr-review-agent` again against the updated PR diff. Reply to or resolve review threads only after the concern is demonstrably addressed. Repeat until all review comments are resolved and required checks pass.
- **No findings:** still record the review outcome through the PR review integration. A successful local review without a submitted GitHub review is not completion of this stage.
- **Review tooling unavailable:** if authenticated GitHub read/write review operations are unavailable, keep the flow open and report the exact integration/tool error. Do not request manual browser review or present manual comment posting as the normal fallback.
- **No human checkpoint here:** do not ask the feature owner to approve PR creation or review completion. Keep the PR open until the review loop is complete, then proceed to step 9.

### 9 — Final human merge gate and completion

- **When:** only after the PR review loop is complete, all review comments are resolved, and required CI/checks pass.
- **What it does:** summarize the PR link, review outcome, resolved comments and checks, then ask the feature owner for the final explicit decision: authorize merge to `main` or defer/decline. The human may give that approval in GitHub or by directly instructing the agent to merge.
- **If deferred or declined:** do not merge. Leave the PR open, record the hold, and keep the feature flow open.
- **If approved:** merge the PR to `main` using the repository's merge policy, then verify the PR is merged and the resulting commit is on `main`. If merge fails, report the blocker and keep the flow open; never claim completion based only on approval.
- **Completion:** close the feature flow only after merge is verified. Release/deployment is not implied by merge and, if applicable, follows the repository's separate release process; do not add another human checkpoint to this feature flow for it.
- **Run evidence:** record the explicit merge authorization in `approvals.md`; after verification, record the merge commit and final state in `manifest.md` and `pull-request.md`.

### 0 and 6 — Memory (read before, write after)

- **Read (step 0):** before BA, design and developer, fetch only the facts relevant to the task: `java -Dmemory.store=memory_pipeline/memory_store.json -cp <classes+deps> memory.Main read <branch> "<task>"`. `bash pipeline/memory-read.sh "<task>"` does this for you. Output is capped at 500 tokens and namespaced `serviceforge:<branch>:dev`.
- **Write (step 6):** after the review, propose each decision or finding worth keeping: `bash pipeline/memory-write.sh <branch> <type> <task-name> "<text>"`. The write path filters chatter and duplicates; only durable, approved facts are stored. Memory holds decisions, not conversation.
- **Run evidence:** record the write proposal, memory tool outcome, retained/discarded result and any resulting reference ID; never copy credentials or the full memory store.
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
