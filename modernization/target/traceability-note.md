# Traceability note (E2 Step 3)

Chain required: legacy file, feature, AC, module, task, story, scenario. Each link below is a document that names the link before it: the feature catalog cites the legacy file, the routing table maps the feature to a module, the backlog names the module and the AC, the stories name the tasks, and the scenario files name the AC and the story's capability. Provenance: the owner accepted E1 in chat; all gate files read PENDING; this note records no approval.

## Chain

### Feature F-2 (book a job)

| Link | Content | Document |
|---|---|---|
| Legacy file | `backend/src/main/java/com/serviceforge/service/TechnicianAvailabilityService.java:58-85`, `backend/src/main/java/com/serviceforge/controller/JobController.java:25-39`, `frontend/src/app/technician-calendar/technician-calendar.component.ts:49-72` | `specify/functional-requirements.md` F-2 source table |
| Feature | F-2 Book a job for a technician | `specify/functional-requirements.md` |
| AC | AC-2.1 to AC-2.10 (2.9 buffer rule; 2.10 no lock) | `specify/functional-requirements.md` |
| Module | `com.serviceforge.controller`, `com.serviceforge.service`, `com.serviceforge.dto`, `com.serviceforge.model`, `frontend/src/app/technician-calendar`, `frontend/src/app/services` | `target/complexity-routing-table.md` feature to module map; LLDs `lld-specs/com-serviceforge-service.md`, `com-serviceforge-controller.md`, `frontend-src-app-technician-calendar.md` |
| Task | T-01 (HUMAN), T-12, T-16, T-18, T-29 | `target/task-backlog.md` |
| Story | S-02 | `target/feature-stories.md` |
| Scenario | BJ-01 to BJ-09, BJ-IF-REPLICATE, BJ-IF-FIX, PC-03; baseline anchors #9, #114 to #127 | `target/behavioral-test-scenarios/book-job.md` |

### Feature F-8 (confirm a held reservation)

| Link | Content | Document |
|---|---|---|
| Legacy file | `backend/src/main/java/com/serviceforge/service/PartService.java:228-249`, `backend/src/main/java/com/serviceforge/service/DefaultReservationCritic.java:24-40`, `frontend/src/app/parts-reservation/parts-reservation.component.ts:59-71` | `specify/functional-requirements.md` F-8 source table |
| Feature | F-8 Confirm a held reservation | `specify/functional-requirements.md` |
| AC | AC-8.1 to AC-8.8 (8.3 "Confirmed" text; 8.7 critic rules) | `specify/functional-requirements.md` |
| Module | `com.serviceforge.controller`, `com.serviceforge.service`, `com.serviceforge.data`, `com.serviceforge.model`, `frontend/src/app/parts-reservation`, `frontend/src/app/services` | routing table; LLDs `com-serviceforge-service.md`, `frontend-src-app-parts-reservation.md` |
| Task | T-04 (HUMAN), T-17, T-18, T-31 | `target/task-backlog.md` |
| Story | S-09 | `target/feature-stories.md` |
| Scenario | CF-01 to CF-08, CF-IF-REPLICATE, CF-IF-FIX; baseline anchors #10, #11, #24 to #29, #46, #52, #54, #55, #102, #103, #106, #107 | `target/behavioral-test-scenarios/confirm-reservation.md` |

### Feature F-11 (AI dispatcher gateway)

| Link | Content | Document |
|---|---|---|
| Legacy file | `mcp-server/src/server.ts:12-34`, `mcp-server/src/budget.ts:35-62`, `mcp-server/src/sanitize.ts:10-47`, `mcp-server/src/client.ts:5`, `mcp-server/src/scope.ts:10-15`, `mcp-server/src/confirm.ts:13-26` | `specify/functional-requirements.md` F-11 source table |
| Feature | F-11 Let an AI dispatcher assistant work within guardrails | `specify/functional-requirements.md` |
| AC | AC-11.1 to AC-11.10 | `specify/functional-requirements.md` |
| Module | `mcp-server/src` | routing table; LLD `lld-specs/mcp-server-src.md` |
| Task | T-08, T-21, T-22, T-24 (and T-03, T-23 for the one text of AC-4.9) | `target/task-backlog.md` |
| Story | S-12 (S-13 for ADR-011) | `target/feature-stories.md` |
| Scenario | DM-01 to DM-12, DM-IF-REPLICATE, DM-IF-FIX; baseline anchors #128 to #163 (all 36 MCP tests) | `target/behavioral-test-scenarios/dispatcher-mcp.md` |

### Feature F-4 (job board; screen and tool)

| Link | Content | Document |
|---|---|---|
| Legacy file | `backend/src/main/java/com/serviceforge/service/JobBoardService.java:23-38`, `backend/src/main/java/com/serviceforge/controller/DispatchController.java:44-69`, `frontend/src/app/job-board/job-board.component.ts:6-66`, `mcp-server/src/server.ts:49-68` | `specify/functional-requirements.md` F-4 source table |
| Feature | F-4 Review all jobs on the dispatcher job board | `specify/functional-requirements.md` |
| AC | AC-4.1 to AC-4.9 | `specify/functional-requirements.md` |
| Module | `com.serviceforge.controller`, `com.serviceforge.service`, `com.serviceforge.dto`, `frontend/src/app/job-board`, `frontend/src/app/services`, `frontend/src/app/models`, `mcp-server/src` | routing table; LLDs `com-serviceforge-service.md`, `frontend-src-app-job-board.md`, `mcp-server-src.md` |
| Task | T-14, T-16, T-18, T-26, T-30, T-03 (HUMAN), T-23 | `target/task-backlog.md` |
| Story | S-04, S-05, S-13 | `target/feature-stories.md` |
| Scenario | JB-01 to JB-09, JB-IF-REPLICATE, JB-IF-FIX; baseline anchors #83 to #89, #155 | `target/behavioral-test-scenarios/job-board.md` |

## Where it breaks

Every break found while building the chain. None is hidden; none is fixed here because the fix belongs to a document this step may not edit.

| # | Break | Where | Effect |
|---|---|---|---|
| B-1 | The routing table's feature to module map is narrower than the module lists in E1. F-1 omits `com.serviceforge.service`; F-3 omits `com.serviceforge.data`; F-5 omits `com.serviceforge.data`, `com.serviceforge.model` and `frontend/src/app/models`; F-12 omits `frontend/src/environments`, `frontend/src/app/technician-calendar` and `frontend/src/app/parts-reservation`. | `target/complexity-routing-table.md` against `specify/functional-requirements.md` module lines | Every feature still maps to at least one routed module and the check passes. The stories and LLDs use E1's fuller lists; the routing bridge should be widened by the planner. |
| B-2 | E1 names two modules that are not in the 15-module routing denominator: `frontend/src/environments` (F-12; holds the API base, AC-12.1) and `frontend/src/assets` (F-13; five screenshots). | `specify/functional-requirements.md` F-12, F-13 module lines; `target/module-scores-raw.md` | No routing mode and no LLD for either. The API base constant is specified in `lld-specs/frontend-src-app-services.md` and the assets in `lld-specs/frontend-src-app-how-it-works.md`; the routing table does not cover them. |
| B-3 | 73 of the 118 ACs are named in no task's acceptance-criterion text (the backlog names 45). They are linked to tasks by feature through the stories (the task owns the module the feature uses), not by an AC id on the task. Ids: AC-1.6, AC-1.7, AC-1.9, AC-2.1, AC-2.3, AC-2.4, AC-2.5, AC-2.6, AC-2.8, AC-3.1, AC-3.2, AC-3.5, AC-3.6, AC-3.7, AC-3.8, AC-4.2, AC-4.3, AC-5.1 to AC-5.9, AC-6.1, AC-6.2, AC-6.3, AC-6.4, AC-6.7, AC-6.8, AC-6.10, AC-7.1 to AC-7.6, AC-7.9, AC-8.1, AC-8.2, AC-8.4, AC-8.5, AC-8.8, AC-9.1 to AC-9.8, AC-10.3 to AC-10.6, AC-11.2 to AC-11.7, AC-11.9, AC-12.2, AC-12.6, AC-13.2, AC-13.6, AC-13.7, AC-13.8, AC-14.2, AC-14.3, AC-14.5. | `target/task-backlog.md` against `specify/functional-requirements.md` (script count of AC ids in the backlog text) | A task can be accepted without a named criterion for these ACs. The scenario files carry them; the backlog should cite them. |
| B-4 | Task T-36 states that every one of the 118 ACs is pinned by a baseline test (57) or a new test (61). 16 of the 61 are absence or unassertable ACs and two more are partly NEEDS-EVIDENCE (see `ac-coverage-check.md`); for these the evidence is a recorded search or a capture, not a passing test. | `target/task-backlog.md` T-36 | The T-36 acceptance sentence cannot be met literally for 18 ACs. |
| B-5 | T-AC-13 and T-AC-14 are defined in `feature-stories.md` and are cited by no task in `task-backlog.md`. | `target/feature-stories.md`, `target/task-backlog.md` | No task owns "choice recorded before the dependent task" or "measurement recorded before a threshold"; T-01 to T-06 and T-10 are the natural owners. |
| B-6 | T-05 and T-38 name `none (process)` as module and cite gate files, not code, as evidence. | `target/task-backlog.md` | No LLD can own them (the LLD denominator is the 15 modules); they are covered by story S-18 and S-24 and by scenarios PH-10 and PH-12. |
| B-7 | Four AC bodies cannot be written until the legacy is built and run: AC-1.3, AC-2.2, AC-3.3 and the non-numeric half of AC-10.2 (E1 NEEDS-EVIDENCE register). The scenarios EC-01 to EC-04 hold the capture step, not an expected value. | `specify/functional-requirements.md` register; `target/adr-log.md` ADR-015 | The controller LLD refuses to assert a body for these; T-09 must run before T-18 is accepted. |
| B-8 | The five open human decisions (ADR-007, ADR-008, ADR-011, ADR-012, ADR-018) leave eight ACs with a branch: AC-2.10, AC-12.8, AC-10.1 (if authentication is added), AC-4.9, AC-8.3, AC-12.3, AC-13.1, AC-13.3 and the wording of two fixes. Conditional scenarios exist for each; AC-12.8 and AC-10.1 under "add authentication" have no scenario because that is new scope. | `target/behavioral-test-scenarios/` | Dependent tasks (T-12 and T-16 for ADR-007, T-23 for ADR-011, T-31 for ADR-012, T-27 and T-28 for ADR-018) are blocked until a person records a choice. |
| B-9 | The harness folder `parity/` and its script names are placeholders (`target-architecture.md` 4.4, T-10). The LLDs and scenarios use them verbatim. | `target/target-architecture.md` | A rename needs a sweep over four documents. |
| B-10 | `scan/nfr-baseline.md` and `scan/compliance-map.md` are `Status: draft` and `gates/locks.json` does not exist, so the NFR and compliance test plans rest on unlocked inputs (C-7). The draft NFR-31 text says four CORS methods; the code lists five and the target follows the code (C-5). | `target/target-test-strategy.md` | The plans must be re-checked if a person amends E1. |
| B-11 | The compliance score of `frontend/src/app/parts-reservation` is 1 although PII-03 flows through it (R-09). The LLD adds it to the compliance review by hand; the routing mode stays Rewrite. | `target/complexity-routing-table.md`; `target/risk-register.md` R-09 | The module is not routed through "Rewrite with compliance review" in the table. |
| B-12 | No scenario can assert a latency, throughput, availability, accessibility or coverage number: twelve NFRs (NFR-12 to NFR-23) are NEEDS-EVIDENCE and the test plan names the measurement, not a threshold. | `target/target-test-strategy.md`, NFR test plan | These NFRs have a test that records evidence but cannot fail on a number until a person sets one (T-AC-14). |

No other break was found: every feature maps to at least one routed module; every routed module has an LLD; every one of the 38 tasks appears in a story; every AC id in the stories exists in E1 (118 of 118, zero fabricated).
