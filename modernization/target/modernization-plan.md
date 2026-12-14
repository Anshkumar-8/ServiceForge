# Modernization plan (E2 Step 2)

Consumes `modernization/target/target-architecture.md`, `adr-log.md`, `user-preferences.md` and `guardrails.md` as constraints; none is reopened. Routing and scores: `modernization/target/complexity-routing-table.md`. Tasks: `modernization/target/task-backlog.md`. Risks: `modernization/target/risk-register.md`. Cost: `modernization/target/token-spend-forecast.md`.

**Provenance (Confirmed fact).** The repository owner accepted the E1 package in chat on 2026-12-14. The E1 gate files (`modernization/gates/architecture-gate.md`, `modernization/gates/scope-gate.md`) and the E2 Step 1 gate (`modernization/gates/target-gate.md`) read `Gate: PENDING`; a person signs them by editing the files. `scan/nfr-baseline.md` and `scan/compliance-map.md` are `Status: draft` and `gates/locks.json` does not exist. The architecture scored 86.1 at iteration 1 (hard fails 0) with four minor findings fixed in iteration 2 and not re-scored (`modernization/gates/target-gate.md`). This plan does not mark anything approved.

## Migration strategy

[Target intention] Target: Java 21 and Spring Boot 3.x with Maven for `backend/`, React with TypeScript and Vite replacing Angular in place at `frontend/`, the Node `mcp-server/` upgraded in place, no database (ADR-002, ADR-003, ADR-004, ADR-005). Equivalence anchor: the 163-test regression baseline (127 JUnit, 36 `node --test`), ported unchanged, and the 118 acceptance criteria of 14 features (57 pinned by baseline tests, 61 not; `modernization/document/test-baseline/gap-scenarios.md`).

Approach, in order:
1. **Safety net first (M0).** Build the legacy from tag `legacy-frozen-v1`, confirm the 163 tests, capture every route response and the framework-produced error bodies, and build the Parity Harness (ADR-014, ADR-015; T-08 to T-12). No module converts before a replayable legacy capture exists.
2. **Human decisions first (M0).** ADR-007, ADR-008, ADR-011, ADR-012 and ADR-018 are each a HUMAN task (T-01 to T-04, T-06). The ADR default is replicate (ADR-011 proposes the single fix). The planner does not decide them. A task that would change with the decision depends on it.
3. **In place, container by container.** The three containers are cut at the HTTP contract, so the backend, the MCP server and the frontend convert in parallel after M0 (ADR-001). Class names and routes stay so the baseline tests port unchanged.
4. **Mode per module is the output of the scores** (`complexity-routing-table.md`): 10 Rewrite with compliance review (rule-forced), 2 Rewrite, 2 Automated transform, 1 Lift-and-shift, no Strangler, no exclusion. No module is on the exclusion list; the seven excluded members X1 to X7 are dropped inside their modules after the A-10 search (T-11).
5. **Facades before dependents.** The Parity Harness and the `ApiClient` (`frontend/src/app/services`) come before the screens that depend on them. No Strangler module exists, so no feature flag is planned.
6. **Prove, do not assert.** Each milestone ends with a check named in a task: baseline tests pass unchanged (T-19, T-21), harness diff has zero unexplained entries (T-20), new tests cover the 61 unpinned ACs (T-32), full run (T-36).

Explicit non-goals: authentication (unless T-02 says otherwise), pagination, hosting, container images, new endpoints, a technician-list MCP tool, any database.

## EPIC structure

| EPIC | Name | Modules | Tasks | Done when |
|---|---|---|---|---|
| E-1 | Decisions and provenance | none, plus the modules each decision affects | T-01 to T-07 | Four ADR decisions, ADR-018 and the gates recorded by a person; versions pinned |
| E-2 | Parity and safety net | `com.serviceforge.controller`, `mcp-server/src`, model and data for the A-10 check | T-08 to T-12 | Legacy capture and harness self-test pass; X1 to X7 verified; booking behaviour recorded |
| E-3 | Backend platform and domain | `com.serviceforge`, `com.serviceforge.model`, `com.serviceforge.dto`, `com.serviceforge.data` | T-13 to T-15 | Java 21 build, model, DTOs, seed |
| E-4 | Backend services and API | `com.serviceforge.service`, `com.serviceforge.controller` | T-16 to T-20 | 127 JUnit tests pass unchanged; harness diff clean |
| E-5 | MCP server upgrade | `mcp-server/src` | T-21 to T-24 | 36 tests pass unchanged; lint and audit run |
| E-6 | Web Frontend React | the eight `frontend/src/app` modules | T-25 to T-33 | Five screens behave as the AC tables; Vitest, lint, audit pass |
| E-7 | Security, compliance and release | all | T-34 to T-38 | PII log exclusion, scans, end-to-end run, human release sign-off |

## Sprint plan

Relative sprints, no calendar dates (none supplied). Each sprint follows the conversion order in `complexity-routing-table.md`.

| Sprint | Milestone | Tasks | Exit check |
|---|---|---|---|
| S0 | M0 | T-01 to T-11 | 163 legacy tests pass on the build machine; harness self-test passes; the four ADR decisions are recorded or the dependent tasks are marked blocked |
| S1 | M1 | T-13, T-14, T-15, T-21 (MCP upgrade in parallel), T-25 | Backend compiles on Java 21 with model, DTO and seed; MCP 36 tests pass; Vite project runs on port 4200 |
| S2 | M2, M3 | T-12, T-16, T-17, T-22, T-23, T-24, T-26 | Services pass their baseline suites; MCP lint and audit recorded; `ApiClient` in place |
| S3 | M2, M4 | T-18, T-19, T-20, T-27, T-28, T-33 | 127 JUnit pass; harness diff clean; shell, dashboard and guide done |
| S4 | M4 | T-29, T-30, T-31, T-32 | Three screens and their component tests pass |
| S5 | M5 | T-34, T-35, T-36, T-37, T-38 | PII log test, scans, full run; a person signs T-38 |

Slip rule: see "If one module slips a sprint" in the routing table. Estimates are relative (S, M, L); 38 tasks, of which 7 are HUMAN (T-01 to T-06 and T-38).

## Known gaps

1. **No gate is signed.** E1 gates and the E2 Step 1 gate are PENDING, `nfr-baseline.md` and `compliance-map.md` are drafts, `locks.json` is missing (T-05, R-19). The plan treats E1 as authoritative on the owner's chat acceptance only (A-1).
2. **Open decisions not made here.** ADR-007, ADR-008, ADR-011, ADR-012 (and ADR-018, C-3, C-5, C-9) are HUMAN tasks T-01 to T-04 and T-06; every build task that depends on one lists it.
3. **Compliance score is coarse.** 10 of 15 modules score 5 by file match; `frontend/src/app/parts-reservation` scores 1 although it displays reservations (R-09). Derived scores were not overridden except the one behavioural proxy in `com.serviceforge.model` (4 to 2).
4. **Mode label versus work.** The compliance rule forces Rewrite with compliance review on the backend and MCP modules whose framework gap is 2; the planned work is an in-place port with unchanged class names and tests (R-21). The label is the rule's output, the effort is smaller.
5. **Counts exclude template files.** Line counts and the behavioural proxy come from source files; the 160-line `how-it-works` template and the other Angular HTML templates are not counted, so frontend estimates are understated.
6. **Estimates and token figures are illustrative.** S/M/L is relative; the forecast formula and its coefficients are placeholders (`token-spend-forecast.md`).
7. **No calendar dates, no performance numbers.** NFR-12 to NFR-23 remain NEEDS-EVIDENCE; the harness measures the legacy first (R-10, T-10).
8. **Harness location.** `parity/` at the repository root is fixed by this plan as the placeholder of section 4.4 (T-10); a person may rename it.
9. **Plan check.** Result of `node scripts/re/e2-checks.mjs plan` is recorded in `modernization/status.md` and the hand-off; see the status line for the outcome.
