---
name: review-checklist
description: The five-area code-review checklist (AC verification, quality, security, compliance, design alignment) with Pass / Fail / Needs Human Decision verdicts and a Ship / No-Ship rule. Preloaded by pr-review-agent; load it before judging any diff.
user-invocable: false
---

> **Packaged copy.** Source of truth: `.claude/rules/review-checklist-rule.md` in the ServiceForge repo. This copy is
> ServiceForge-specific (the item text names its spec files, rules and classes). To use the plugin on another
> project, replace the item text and keep the verdict and output contract.


# Rule: The code-review checklist (the review standard for this repo)

Used by `review-agent` after the tester stage and before any PR. The review challenges *should this ship*, which tests cannot answer.
Every item is a condition on the code that resolves to exactly one of **Pass**, **Fail**, **Needs Human Decision**.
Needs Human Decision means the evidence is missing or ambiguous. It is never a polite Pass. Evidence for every item is `file:line` or a quoted line, never "looks fine".

Review scope: the diff of the branch under review against its base (`git diff <base>...HEAD`), read as whole files. Do not review untouched code.

## 1. Jira AC verification (the story is `pipeline/features/feature-N-*.md`, re-read fresh)
- [ ] **AC-1.1** For every AC id in the spec's Definition of Done, name the production code path (`file:line`) that implements it, including Angular UI and service/API paths for human-facing criteria. An AC with no code path is **Fail**.
- [ ] **AC-1.2** For every AC, name the test that covers it, including frontend/UI and integration tests for user-facing criteria. A test that asserts only status code when the AC also states a body, a message, a stock change, or a visible UI outcome is **Fail** (superficial).
- [ ] **AC-1.3** AC met only on the surface: the code returns the right status but the stated side effect is missing (for example R24 says stock is restored: `availableOf` must actually stop counting the row). Missing side effect is **Fail**.
- [ ] **AC-1.4** Any AC the spec marks manual (R30) or any `Needs human decision` question in the spec has a recorded human result. If not, **Needs Human Decision**.
- [ ] **AC-1.5** Spec text that disagrees with the code (spec says "on hand", code says "available") is listed in `pipeline/decisions/`. Not listed is **Fail**.

## 2. Quality audit
- [ ] **QA-2.1** Naming: new classes, methods and fields follow `build-code-skill` conventions (package-by-layer, constructor injection, no field `@Autowired`). Any field injection is **Fail**.
- [ ] **QA-2.2** Controllers return `ResponseEntity` and contain no business rule (stock, status or duplicate checks live in `service/`). A rule in a controller is **Fail**.
- [ ] **QA-2.3** Scope creep: every new file and public endpoint traces to an AC id or a `D#` decision. One that traces to neither is **Fail**.
- [ ] **QA-2.4** No dead code: no unused import, commented-out block, `TODO`, `System.out` or `printStackTrace` in changed files. Any is **Fail**.
- [ ] **QA-2.5** Shared state touched by more than one request is guarded by the single `PartService` lock. A new read-modify-write outside the lock is **Fail**.
- [ ] **QA-2.6** For human-facing features, the implemented Angular screen or interaction is discoverable from the app and covers the UI behavior/states promised by the spec. A backend-only implementation without an approved non-UI exception is **Fail**.

## 3. Security review
- [ ] **SEC-3.1** The secrets-scan hook reported clean for this diff: `.claude/hook-logs/secrets-scan.log` has a `CLEAN` line for every changed file and no `BLOCKED` line without a later `CLEAN` line for the same file. Do **not** re-run the scan. Log missing or a file with no entry is **Needs Human Decision**; a `BLOCKED` with no later `CLEAN` is **Fail**.
- [ ] **SEC-3.2** Injection (OWASP A03): no string-built query, shell command or path from request input. Any is **Fail**.
- [ ] **SEC-3.3** Input validation: every request field the code reads is validated before use (null, blank, range, length). A field used unvalidated is **Fail**.
- [ ] **SEC-3.4** Error handling (OWASP A05, A09): no stack trace, class name or internal path in an error body. Error bodies are `ApiError`. A raw exception message returned to a client is **Fail**.
- [ ] **SEC-3.5** Prompt injection (LLM lens): no business rule reads `notes` or any free-text field (`pipeline/rules/job-notes-injection-guardrail.md`). Grep `getNotes()` in `service/`: only storing and the 500-character length check are allowed. Any other read is **Fail**.
- [ ] **SEC-3.6** Excessive agency (LLM lens): the MCP server's `dispatch` tools (`reserve_part`, `release_part`) require `confirmed: true` and are off by default (`SERVICEFORGE_SCOPE`). A destructive tool without that check is **Fail**.
- [ ] **SEC-3.7** Sensitive data in logs or output: no credential, token or personal data in logs, error bodies or test fixtures. Any is **Fail**.

## 4. Compliance (every committed rule)
- [ ] **CMP-4.1** `pipeline/rules/overlap-checks.md`: no reservation or critic code calls its own overlap test, hardcodes `45`, or references `TRAVEL_BUFFER_MINUTES`. Booking changes only through `bookJob(...)`. Any is **Fail**.
- [ ] **CMP-4.2** `pipeline/rules/job-notes-injection-guardrail.md`: the injection test exists and compares notes vs no-notes outcomes. Missing is **Fail**.
- [ ] **CMP-4.3** `AGENTS.md`: errors use `ApiError`, no database dependency, no external service. A new dependency in `pom.xml` without a decision under `pipeline/decisions/` is **Fail**.
- [ ] **CMP-4.4** Feature 1 contract: `Job`, `JobStatus`, `BookJobRequest`, `TechnicianAvailabilityService`, `JobController` are unchanged by this diff (`git diff <base> -- <those files>` is empty). Any change is **Fail**.

## 5. Design alignment
- [ ] **DES-5.1** Behaviour matches the decisions in `pipeline/decisions/feature-N-decisions.md` (D3 availability formula, D6 idempotency order, D8 check order). A deviation not recorded as a new decision is **Fail**.
- [ ] **DES-5.2** Out-of-scope list in the spec: nothing in the diff implements an item the spec lists as out of scope. Any is **Fail**.
- [ ] **DES-5.3** No new layer or pattern outside package-by-layer. A new package without a decision is **Fail**.
- [ ] **DES-5.4** Existing Feature 3 behaviour (`DELETE /api/reservations/{id}` removes the row) is unchanged. Changed is **Fail**.

## Seeded failure conditions (the checklist must be able to say no)
These conditions must each return **Fail**, and the review stage is only credited if at least one has been shown to flip a run to No-Ship:
1. A hardcoded credential in a changed file (SEC-3.1, SEC-3.7).
2. A business rule that reads `notes` (SEC-3.5, CMP-4.2).
3. An AC whose only test checks the status code while the AC states a stock change (AC-1.2, AC-1.3).
4. A reservation class that hardcodes `45` or the travel buffer (CMP-4.1).
5. A raw exception message or stack trace in an error body (SEC-3.4).
6. A new public endpoint that traces to no AC (QA-2.3).

## Output contract (the report mirrors this file)
One section per area 1 to 5, one row per item: `ID | Pass / Fail / Needs Human Decision | evidence | note`.
End with `Ship` or `No-Ship` and a justification. Any **Fail** means No-Ship. Any **Needs Human Decision** with no Fail means "Ship only after a named human resolves it": say who and what.
Separate "does not work" (a tester matter) from "should not ship this way" (a review matter) in the justification.
