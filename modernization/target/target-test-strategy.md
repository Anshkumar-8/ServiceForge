# Target test strategy (E2 Step 3)

Scope: the converted ServiceForge (Java 21 and Spring Boot 3.x backend, React + TypeScript + Vite frontend replacing Angular in `frontend/`, MCP server upgraded in place, no database). Behaviour is 1:1 with the 118 acceptance criteria and the 163-test locked baseline except where an ADR says otherwise. Classification: statements about the legacy cite an E1 document or `path:L` (Confirmed fact); everything else is Target intention or ASSUMPTION.

Provenance: the owner accepted the E1 package in chat on 2026-12-14; every gate file reads PENDING; `scan/nfr-baseline.md` and `scan/compliance-map.md` are `Status: draft`; `gates/locks.json` is absent (`target-architecture.md` section 2). Nothing here is approved, and no threshold below is an agent decision beyond the equalities already in the E1 sources.

Open human decisions the tests are conditional on (not decided here): ADR-007 (T-01), ADR-008 (T-02), ADR-011 (T-03), ADR-012 (T-04), ADR-018 (T-06). The conditional scenarios are listed in the table at the end of this document.

## Equivalence harness

Purpose: the only mechanism that answers "does the converted system still do what the legacy one did?" (ADR-014). It is test tooling, not a runtime container (`target-architecture.md` 4.4). Folder name `parity/` and script names are placeholders fixed by T-10 (ASSUMPTION).

**Inputs.** (1) One request script, derived from `modernization/specify/functional-requirements.md` and `modernization/document/test-baseline/gap-scenarios.md`: every one of the 15 routes, every documented status and `ApiError` message, the 61 gap scenarios that are runnable over HTTP, and the four framework-produced cases (AC-1.3, AC-2.2, AC-3.3, AC-10.2). (2) The legacy built from git tag `legacy-frozen-v1` (`mvn -B -f backend/pom.xml -DskipTests package`, run on port 8080) and the target backend started the same way on a second port. (3) The MCP server of each side pointed at its own backend by `SERVICEFORGE_BASE_URL`.

**Procedure.**

1. T-08: build the legacy and run its 163 tests; all must pass before anything is recorded (closes A-11, T-AC-3).
2. T-09: start the legacy clean, replay the script once and store each response as a recording: method, path, query, request body, status, the headers that matter (`Content-Type`, `Access-Control-Allow-Origin`, `Access-Control-Allow-Methods`, `Allow` on a 405) and the body. Recordings are captured, never written by hand.
3. T-10: `node parity/run.mjs --legacy <url> --target <url>` replays the same script, in the same order, against a freshly restarted legacy and a freshly restarted target (state is in memory and re-seeded at each start, AC-14.4), and diffs status, selected headers and body field by field. `node --test parity/` checks the harness against a recorded legacy run and must report zero diffs (T-AC-4).
4. T-20: the replay against the assembled target must report zero unexplained diffs (T-AC-7).

**Normalisation.** Only values the legacy produces from the clock or a generator are normalised, each by a named rule in the harness: the run date inside seeded and booked job times is replaced by the token `<today>`; `createdAt` is replaced by `<timestamp>` after checking it parses as the legacy format; a generated `requestId` (a `UUID` on the sku route, `PartService.java:125-126`) is replaced by `<uuid>` after checking the pattern; job and reservation ids are compared as issued, because both sides start from the same seed and replay the same order. Nothing else is normalised. JSON key order is compared as-is because Jackson field order is part of the legacy output.

**Whitelist (explained differences).** A diff is accepted only if it is listed in `parity/whitelist.json` with the ADR that allows it, and the list is part of the review. Allowed entries: the ADR-018 stack strings (only after T-06 confirms) and the ADR-011 tool description (only after T-03 confirms). Everything else, including a difference in a framework-produced body, is reported and stops the release for a person's decision (C-2). The harness never auto-whitelists.

**What it compares per container.**

| Container | Mechanism | Evidence of equality |
|---|---|---|
| `Backend API` | HTTP replay of the script, recording against replay | status, headers, body; zero unexplained diffs |
| `MCP Server` | the in-memory MCP client (`mcp-server/src/confirm.test.ts:L11-L29`) lists tools and calls each of the six against each backend | tool names, schemas, descriptions and results equal; the ADR-011 text is the only allowed difference after T-03 |
| `Web Frontend` | not replayed over HTTP; behaviour is proved by the new Vitest component tests written from the 25 UI-axis ACs (PH-07), and a text diff of the rendered guide and shell against the legacy | component tests pass; text diff empty apart from ADR-018 strings |
| Concurrency | the characterisation test of T-12 and the ported concurrency tests (#19, #38, #56, #91, #99) | the ported tests pass unchanged; the T-12 outcome is recorded, not asserted (AC-2.10) |

**Same-machine rule.** Legacy capture and target replay run on the same machine in the same session (R-23); a failing diff is repeated once before it is reported.

**What it cannot prove.** Frontend visual layout is not compared pixel by pixel; the five guide screenshots are carried unchanged (ADR-018). Behaviour under two simultaneous bookings is only recorded (ADR-007). Latency and throughput are only measured (NFR plan below).

## Reuse assessment

| Existing asset | Count or location | Verdict | Reason and condition |
|---|---|---|---|
| Backend JUnit baseline | 127 tests in 8 suites (`regression-baseline.md` rows 1 to 127) | Reuse unchanged | Ported without renaming because package-by-layer and class names are kept (ADR-002). Must pass 127 of 127 (T-19, T-AC-6). Conditions: test seams `PartService#reserve/3`, `Job#setStatus/1`, the one-argument `PartService` constructor are kept (T1 to T3, C-8); `TechnicianAvailabilityServiceTest` builds times from the run date (`regression-baseline.md` notes); two tests read production source text and require the paths `backend/src/main/java/com/serviceforge/service/` and `controller/` to stay (#107, #108) |
| MCP `node --test` baseline | 36 tests in 5 files (`regression-baseline.md` rows 128 to 163) | Reuse unchanged | Runs on `node --test` after the dependency upgrade (T-21); the five exports they import must keep their names (`mcp-server-src.md`) |
| Gap scenarios | 61 rows (`gap-scenarios.md`) | Reuse as the source of new tests | Each row becomes a target test (JUnit with `@SpringBootTest` for CORS, Vitest for UI, `node --test` for MCP, harness for HTTP). They are not part of the lock until a person approves them |
| Karma and Jasmine specs | 13 specs in `frontend/src/app/job-board/job-board.component.spec.ts` and `frontend/src/app/services/job-board.service.spec.ts` | Do not reuse as a baseline | Never run, results unknown (`regression-baseline.md` "Not in the baseline"; ADR-003). Their titles are a checklist for `JobBoardPage` and `ApiClient` tests only |
| `confirm.test.ts` in-memory MCP client harness | `mcp-server/src/confirm.test.ts:L11-L29` | Reuse | Basis for the new MCP tests (AC-3.2, AC-3.4, AC-11.1, AC-11.3, AC-11.4, AC-11.10) |
| Forward-engineering factory tests | under `pipeline/`, `scripts/`, `training/` | Not evidence | Excluded by `modernization/README.md` and `re-evidence-discipline` |
| New: Vitest + React Testing Library + jsdom | `frontend/` (A-7) | New | One component test per UI-axis AC (T-32, T-AC-9) |
| New: `@SpringBootTest` + `MockMvc` | `backend/src/test` | New | CORS scenario SS-05; framework-body assertions EC-01 to EC-04 |
| New: `pii-log-exclusion` | `backend/src/test` | New | PC-01 (T-34) |

## NFR test plan

Source: `target-architecture.md` section 6 (NFR-01 to NFR-32) and `modernization/scan/nfr-baseline.md`. A numeric NFR gets an equality test with the baseline value. An NFR marked NEEDS-EVIDENCE gets a named test and the measurement that must set its threshold; **no pass threshold is invented** and the marker travels forward (T-AC-14).

| Id | Test (name) | Threshold or the measurement that sets it |
|---|---|---|
| NFR-01 travel buffer 45 minutes | `NFR01_buffer_boundary` = baseline #9 `r28_...` plus #126 `allowsABookingExactlyOneTravelBufferAfterAJob` | equality: 44 minutes refused, 45 allowed; `travelBufferMinutes` 45 in the availability body (TA-01) |
| NFR-02 MCP timeout | `NFR02_timeout_5000ms` (DM-10, fake timer) | equality: abort at 5000 ms |
| NFR-03 default call budget | #158 `MAX_CALLS defaults to 100 and rejects bad values`; #160 | equality: 100 |
| NFR-04 identical-failure cap | #161 `the same failing call is stopped after 3 attempts` | equality: 3 |
| NFR-05 soft warning | #159 `soft warning fires once at 80%, on the warn channel only` | equality: at the 8th of 10 calls, once |
| NFR-06 error text cap | #151 `long error text is capped` | equality: 300 characters plus the ellipsis marker as in the legacy |
| NFR-07 `requestId` and `user` length | #23 `sec33_requestIdAndUserOverLimitAre400AndExactlyAtLimitIsAccepted` | equality: 100 accepted, 101 refused |
| NFR-08 `notes` length | #31 `r26_notesAreStoredAsTextAndOver500CharactersIs400` | equality: 500 accepted, 501 refused |
| NFR-09 minimum quantity | #20 `r7_quantityZeroOrNegativeIs400AndNothingReserved`; #35 | equality: 1 accepted, 0 refused |
| NFR-10 low-stock range | #64, #65, #70, #81 | equality: 0 to 2147483647, raw value not echoed |
| NFR-11 port | SS-01 | equality: 8080 |
| NFR-12 response time | `NFR12_latency_vs_legacy`: replay the script N times against legacy and target on one machine in one session and record the p50 and p95 of each | NEEDS-EVIDENCE. The measurement sets the threshold: the legacy distribution recorded by T-10 (N and the machine recorded with it). A person decides whether the relative budget "no slower than the legacy" becomes a number; none is written here |
| NFR-13 throughput | `NFR13_throughput_vs_legacy` plus the ported #19 and #38 | NEEDS-EVIDENCE. Measurement: requests per second at a fixed client count of the legacy under the same script; threshold set from it by a person. #19 and #38 must pass unchanged |
| NFR-14 availability | `NFR14_restart_and_start` (the process starts and serves the script after a clean start) | NEEDS-EVIDENCE for any availability figure. Measurement: observed start time and failure count of the legacy over a recorded number of starts; no figure is set |
| NFR-15 RPO and RTO | `NFR15_reseed_on_restart` = SS-04 | NEEDS-EVIDENCE for any objective. Test asserts only the legacy characteristic: restart returns the seed (AC-14.4) |
| NFR-16 data volume | `NFR16_growth_vs_legacy`: insert rows into jobs and reservations until a recorded row count and measure the read time of `GET /api/parts` (full scan, NFR-27) on legacy and target | NEEDS-EVIDENCE. The row count and time are recorded from the legacy; no limit is written |
| NFR-17 backend timeout and retry | `NFR17_no_new_timeout_or_retry`: source search of `frontend/src` and `backend/src/main` for timeout or retry configuration | NEEDS-EVIDENCE for a value. Test asserts none is added (the MCP timeout, NFR-02, is the only one) |
| NFR-18 pagination | `NFR18_lists_return_all_rows`: `GET /api/jobs` and `GET /api/reservations` return every row | NEEDS-EVIDENCE for any limit; equality with the legacy body (harness) |
| NFR-19 authentication and rate limiting | `NFR19_no_auth_added`: a write route with no credential behaves as in the legacy (AN-IF-AUTH-NONE) | NEEDS-EVIDENCE for a requirement. Conditional on ADR-008 (T-02): if a person adds authentication this test is replaced by new scope |
| NFR-20 logging and audit | `NFR20_logs_present_and_pii_free` = PC-01; MCP stderr lines DM-03 and DM-08 | NEEDS-EVIDENCE for any metric or trace target. Equality on legacy diagnostics; zero personal-data values in logs |
| NFR-21 accessibility | `NFR21_labelled_controls`: React Testing Library `getByLabelText` for the job board date and status controls and `scope` on its table headers; an automated accessibility rule run (tool open, A-6) on the five screens | NEEDS-EVIDENCE for a target. Measurement: the same checks run on the legacy screens in a browser; the target must not be worse; no score is set |
| NFR-22 test coverage | `NFR22_baseline_green_and_coverage_report`: the 163 tests pass and the coverage reporters of the three containers run | NEEDS-EVIDENCE. Measurement: legacy suite coverage, which was not measured in E1, is measured once in T-08; no percentage is set |
| NFR-23 deployment and environments | `NFR23_local_processes_only`: the run commands of section 4 start all three containers from the repository root | NEEDS-EVIDENCE for any hosting target; none designed |
| NFR-24 all state in memory | SS-04 | characteristic preserved: restart returns the seed |
| NFR-25 one reservation lock | #19, #38, #56, #91, #99 (20 and 50 rounds) | characteristic preserved; single instance by construction |
| NFR-26 booking unsynchronised | BJ-09 characterisation (T-12); BJ-IF-REPLICATE or BJ-IF-FIX after T-01 | NEEDS-EVIDENCE until T-12 records the legacy outcome; conditional on ADR-007 |
| NFR-27 availability recomputed by scan | #4 `r27_cancellingTheJobStopsItsHeldQuantityCounting`; #78 `l9_releasedAndRejectedDoNotCountHeldAndConfirmedDo` | characteristic preserved; no cache (the source-text tests #107 and #108 also hold) |
| NFR-28 idempotent all-or-nothing reserve | #1, #14, #30, #53, #2 | characteristic preserved |
| NFR-29 error contract | #28 `r29_everyErrorStatusCarriesAnApiErrorBody`; EC-05 | 400, 404, 409, 503 each carry an `ApiError` `message` |
| NFR-30 MCP output controls | #146 to #157 (sanitiser), #138 to #144 (scope and confirmation) | characteristic preserved |
| NFR-31 CORS | SS-05 | one origin, `/api/**`, five methods as the code lists (C-5), not four as the draft baseline text says |
| NFR-32 job board response check and cancellation | JB-06, JB-07 (component tests) | characteristic preserved: stale response never overwrites a newer one; invalid shape refused |

## Compliance test plan

Source: `modernization/scan/compliance-map.md` (draft) and `target-architecture.md` section 7. No regulation is asserted. Isolation pattern for all four flows is process-memory isolation: personal data lives only in the `Backend API` process, is not persisted, is not logged, and leaves it only through documented HTTP responses and the MCP output filter. The pattern is tested, not assumed.

| Obligation or flow | Named test | Threshold |
|---|---|---|
| PII-01 `customerName`: captured by the booking form, stored in memory, returned in 201, job lists, job board rows and MCP `get_jobs` | `pii-log-exclusion` (PC-01); `PC-02` body diff of `GET /api/jobs`; sanitiser tests #146 to #150, #156 | zero log lines containing the value; response bodies equal the legacy (the name is returned unredacted to any caller, replicated and flagged to a person under C-4) |
| PII-02 technician `name`: seeded, in lists, board rows, the 409 message, MCP output | `pii-log-exclusion` (409 case, PC-03); harness diff of the 409 message; #118 `conflictMessageNamesTheConflictingJob` | zero log lines containing the name; the 409 message equals the legacy |
| PII-03 reservation `user`: job-route field, "api" on the sku route, returned by every serialised reservation, MCP redaction for email, phone, card only | `pii-log-exclusion`; #23; PC-04 harness diff of `GET /api/reservations`; LR-07 screen does not render it | zero log lines; 100 accepted and 101 refused; list body equals the legacy (ADR-010 replicated) |
| PII-04 reservation `notes`: job-route field, returned unless null, MCP cleaning, never read by a rule | #107 `xcheck_correctness_criticSourceNeverReadsNotes`; #12 `r26_injectionNotesDoNotChangeAnOutOfStockOutcome`; #31; `pii-log-exclusion` | zero log lines; 500 accepted and 501 refused; outcomes identical with and without injection text |
| Isolation design: no persistence, no database, no file, no cache | `ISO1_no_persistence_dependency`: dependency list of `backend/pom.xml` and a search for file or database writes | none present (ADR-005) |
| Isolation design: no new endpoint, no actuator | PC-10: route table equal to the 15 routes | 15 of 15, no extra |
| Isolation design: MCP filter before the model | #146 to #157 | all pass unchanged |
| Technician `region` (location label) | harness diff of `GET /api/technicians` | body equals the legacy; no rule reads `region` (AC-1.9) |
| Responses are not field-filtered (compliance-map note) | PC-02, PC-04 | unchanged from the legacy; a person decides any filtering (new scope, C-4) |
| No authentication, so exposure is any caller of port 8080 (compliance-map note) | `NFR19_no_auth_added`; T-37 documentation check | behaviour equals the legacy; the trusted-network statement exists (conditional on ADR-008) |
| Retention and deletion | PC-09 search | NEEDS-EVIDENCE for any rule; no retention is designed; the search finds none |
| Consent, data-subject access, erasure | PC-09 search | NEEDS-EVIDENCE for any rule; none designed |
| Regulated data not found (cards, government ids, health, date of birth, postal address, email, phone stored, credentials, geolocation) | PC-08 search re-run on the target | zero hits other than the sanitiser patterns and the three SVG coordinates of the guide page (SEC-9) |
| Secrets (SEC-8) | the repository secrets hook log and `PH-06` scans | zero secrets; settings stay `SERVICEFORGE_BASE_URL`, `SERVICEFORGE_SCOPE`, `MAX_CALLS` |
| Data residency (A-9) | none executable | NEEDS-EVIDENCE: where the MCP host and model run is unknown; the measurement is a statement from the owner |
| Dependency vulnerabilities (SEC-1 to SEC-3, SEC-10) | PH-06: `npm audit --audit-level=high` for `frontend` and `mcp-server`; `dependency-check-maven:check` for `backend` | fail on a high or critical finding; the first result of each is recorded; the failure level is ASSUMPTION A-6 |

## Conditional scenarios for open decisions

| Decision | HUMAN task | Scenario set | Branch |
|---|---|---|---|
| ADR-007 unsynchronised booking | T-01 | `book-job.md` BJ-IF-REPLICATE, BJ-IF-FIX | replicate, fix |
| ADR-008 authentication | T-02 | `app-navigation.md` AN-IF-AUTH-NONE, AN-IF-AUTH-ADD | replicate-none; add (new scope, no scenario written) |
| ADR-011 MCP tool text | T-03 | `job-board.md` JB-IF-REPLICATE, JB-IF-FIX; `dispatcher-mcp.md` DM-IF-REPLICATE, DM-IF-FIX | replicate, fix |
| ADR-012 "Confirmed" after rejection | T-04 | `confirm-reservation.md` CF-IF-REPLICATE, CF-IF-FIX | replicate, fix |
| ADR-018 stack names in UI text | T-06 | `app-navigation.md` AN-IF-CONFIRM, AN-IF-REJECT; `how-it-works-guide.md` HW-IF-CONFIRM, HW-IF-REJECT | confirm, reject |
