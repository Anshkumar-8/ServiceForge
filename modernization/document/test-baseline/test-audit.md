# Test audit (legacy-frozen-v1)

Subject: git tag `legacy-frozen-v1`, commit `2c01b4b`. Evidence tier: tier-1 (test and production source read directly; the coverage map is tier-1 name matching, see below).

## Method and limits

- Test counts come from `modernization/document/test-baseline/regression-baseline-raw.json` (163 tests, 163 pass, 0 fail, 0 skipped), written by `node scripts/re/baseline.mjs`, which ran the suites in a throw-away worktree.
- **The coverage map is a name-match approximation, not a coverage run.** `modernization/analyse/coverage-map-raw.md` marks a type referenced when a test source mentions its name and a method referenced when a test calls an identifier of that name. It measures no line, branch or path coverage and must not be quoted as measured coverage. It under-reports where a test reaches code by URL instead of by method name (every `MockMvc` test does), and it over-reports where a name is only mentioned. It also matches names across languages (it lists Java tests against TypeScript model names such as `Job`, which share a name by accident).
- The Karma/Jasmine specs under `frontend/src` were **not run**: no browser is available in the baseline environment. Their results are unknown; they are counted below as present but not run, never as passing.
- AC ids are those of `modernization/specify/functional-requirements.md` (118 ACs in features F-1 to F-14). An AC is "covered" here when at least one baseline test, read by body, exercises its main claim; the AC ids per test are in `regression-baseline.md`.
- No `@SpringBootTest` or `@WebMvcTest` is used: `Not found in source code (searched: grep "SpringBootTest|WebMvcTest" in backend/src/test)`. Every backend HTTP test builds `MockMvcBuilders.standaloneSetup(...)` by hand, so the Spring context, auto-configuration, the CORS bean in `backend/src/main/java/com/serviceforge/ServiceForgeApplication.java:16-26` and framework-produced error bodies are never exercised.

## Pyramid

| Layer | Where | Count | State |
|---|---|---|---|
| Unit (service level, no HTTP) | `backend/src/test/java/com/serviceforge/service/TechnicianAvailabilityServiceTest.java`, `Feature2ReservationServiceTest.java`, `Feature4LowStockServiceTest.java` | 14 + 7 + 4 = 25 | pass |
| Integration (Spring MVC standalone `MockMvc` over real service and in-memory store) | `backend/src/test/java/com/serviceforge/controller/Feature2ReservationApiTest.java` (58), `Feature4LowStockApiTest.java` (24), `ReleaseReservationTest.java` (12), `Feature5DispatcherJobBoardApiTest.java` (7), and `backend/src/test/java/com/serviceforge/service/ReservationServiceSmokeTest.java` (1) | 102 | pass |
| Contract (MCP gateway, in-memory MCP client, stubbed `fetch`) | `mcp-server/src/sanitize.test.ts` (12), `client.test.ts` (7), `confirm.test.ts` (6), `budget.test.ts` (6), `scope.test.ts` (5) | 36 | pass |
| UI-source (Karma/Jasmine specs) | `frontend/src/app/job-board/job-board.component.spec.ts` (11), `frontend/src/app/services/job-board.service.spec.ts` (2) | 13 | **not run** (no browser); not in the baseline |
| End to end | none | 0 | `Not found in source code (searched: grep "e2e|cypress|playwright|protractor" in frontend/src, backend/src/test, mcp-server/src)` |

Totals: backend 127 (25 unit + 102 integration), MCP 36, together 163 run and passing; 13 UI specs not run. These match `regression-baseline-raw.json` (backend 127, client 7, scope 5, confirm 6, sanitize 12, budget 6).

Shape: the pyramid is inverted toward integration for the backend (102 against 25) and has no end-to-end layer. The hand-written frontend has no spec at all except for the Job Board: the technician calendar, the parts screen, the shell, the dashboard and the guide page have none (see below). Some tests are not behavioural: two read production source text (`backend/src/test/java/com/serviceforge/service/Feature2ReservationServiceTest.java:L128-L147`).

## Unreferenced production code

From `modernization/analyse/coverage-map-raw.md` (35 of 44 production files have a referencing test by name). This is the name-match approximation described above, not measured coverage.

Types no test names at all:

| Type | File | Note |
|---|---|---|
| `TechnicianController` (3 handlers) | `backend/src/main/java/com/serviceforge/controller/TechnicianController.java` | no test calls `GET /api/technicians` or its `/{id}` and `/{id}/jobs` forms: `Not found in source code (searched: grep "api/technicians" in backend/src/test, mcp-server/src/*.test.ts)` |
| `ServiceForgeApplication` (`main`, `corsConfigurer`) | `backend/src/main/java/com/serviceforge/ServiceForgeApplication.java` | start-up and the CORS rule are never exercised |
| `PartService.RememberedRequest` | `backend/src/main/java/com/serviceforge/service/PartService.java` | inner record; used indirectly by the idempotency tests, so "unreferenced" is a name-match artefact |
| `AppModule`, `DashboardComponent`, `HowItWorksComponent` | `frontend/src/app/app.module.ts`, `frontend/src/app/dashboard/dashboard.component.ts`, `frontend/src/app/how-it-works/how-it-works.component.ts` | no spec |
| `PartsReservationComponent`, `PartsService` | `frontend/src/app/parts-reservation/parts-reservation.component.ts`, `frontend/src/app/services/parts.service.ts` | no spec |
| `TechnicianCalendarComponent`, `TechnicianService` | `frontend/src/app/technician-calendar/technician-calendar.component.ts`, `frontend/src/app/services/technician.service.ts` | no spec |

Methods that a test reaches only by URL or indirectly (listed as unreferenced by the map, but exercised through `MockDataStore`/`MockMvc`; the map's method list is therefore not a list of untested behaviour): `DispatchController#getJobs/2`, `getParts/0`, `getLowStockParts/1`, `reservePart/2`, `releaseReservation/1`, `unreadableBody/1`, `JobController#bookJob/1`, the `ReservationController` exception handlers, `PartService#validate/1`, `fingerprint/2`, `findReservation/1`, `JobBoardService#listJobs/2`. Each is reached by a baseline test over HTTP (see the citations in `regression-baseline.md`).

Methods with no baseline test reaching them by any route (checked by URL, not by name): `DispatchController#getAvailability/3` and `TechnicianAvailabilityService#isAvailable/3` (`Not found in source code (searched: grep "availability" in backend/src/test; only the MCP tool name in mcp-server/src/scope.test.ts:L35)`), `TechnicianAvailabilityService#getAllTechnicians/0` and `findTechnician/1` as used by the technician routes, and the MCP tools `get_technician_availability` and `list_reservations` (never called in `mcp-server/src/*.test.ts`; only listed in `mcp-server/src/scope.test.ts:L33-L37`). `get_part_stock` is called once, on its 404 path (`mcp-server/src/sanitize.test.ts:L112-L118`).

Getters and setters of DTOs and models (`BookJobRequest`, `Technician`, `JobBoardRow`, parts of `PartReservation`) show as unreferenced; they are exercised by serialization and are not separate findings.

## ACs without a covering test

118 ACs; 57 are exercised by at least one baseline test; **61 are not** and have one scenario each in `gap-scenarios.md`.

Covered (57): AC-1.2, AC-1.6, AC-1.9, AC-2.1, AC-2.3, AC-2.6, AC-2.7, AC-2.9, AC-4.1, AC-4.2, AC-4.3, AC-4.6, AC-4.8, AC-5.1, AC-5.2, AC-5.3, AC-5.6, AC-5.7, AC-5.8, AC-5.9, AC-6.1, AC-6.2, AC-6.3, AC-6.4, AC-6.7, AC-6.8, AC-6.9, AC-6.10, AC-7.1, AC-7.2, AC-7.3, AC-7.5, AC-7.6, AC-7.7, AC-7.8, AC-7.9, AC-8.1, AC-8.2, AC-8.4, AC-8.5, AC-8.7, AC-9.1, AC-9.2, AC-9.4, AC-9.5, AC-9.6, AC-9.7, AC-10.1, AC-10.2, AC-10.6, AC-11.2, AC-11.5, AC-11.6, AC-11.7, AC-11.8, AC-11.9, AC-14.4.

Not covered (61), by feature:

| Feature | ACs with no covering baseline test | Why |
|---|---|---|
| F-1 | AC-1.1, AC-1.3, AC-1.4, AC-1.5, AC-1.7, AC-1.8 | technician routes and the calendar screen are untested |
| F-2 | AC-2.2, AC-2.4, AC-2.5, AC-2.8, AC-2.10 | bean-validation body, booking form, no lock |
| F-3 | AC-3.1 to AC-3.8 (all eight) | availability route and MCP tool never called by a test |
| F-4 | AC-4.4, AC-4.5, AC-4.7, AC-4.9 | job board screen (spec exists but did not run); tool-text contradiction |
| F-5 | AC-5.4, AC-5.5 | parts stock table |
| F-6 | AC-6.5, AC-6.6 | reserve form |
| F-7 | AC-7.4 | absence AC |
| F-8 | AC-8.3, AC-8.6, AC-8.8 | confirm button and screen errors; on-hand unchanged after confirm |
| F-9 | AC-9.3, AC-9.8 | release button; absence AC |
| F-10 | AC-10.3, AC-10.4, AC-10.5 | reservations table; read-only guarantee of the reservations route |
| F-11 | AC-11.1, AC-11.3, AC-11.4, AC-11.10 | server identity, start-up line, fresh counters, 5000 ms timeout |
| F-12 | AC-12.1 to AC-12.8 (all eight) | shell, routing, environment |
| F-13 | AC-13.1 to AC-13.8 (all eight) | guide page |
| F-14 | AC-14.1, AC-14.2, AC-14.3, AC-14.5, AC-14.6 | configuration, CORS, absences |

Caveats on "covered": several ACs are covered only in part, and the gap list does not repeat the uncovered remainder.

- AC-1.6 and AC-14.4: only the 3-job count and the first row (`backend/src/test/java/com/serviceforge/controller/Feature5DispatcherJobBoardApiTest.java:L38-L47`), the two technician-1 jobs (`backend/src/test/java/com/serviceforge/service/TechnicianAvailabilityServiceTest.java:L44-L48`) and the five parts (`backend/src/test/java/com/serviceforge/controller/Feature2ReservationApiTest.java:L611-L621`) are asserted; the three technician seeds are not (AC-1.1 is therefore listed as not covered).
- AC-2.7: the 409 message and the 409 status are covered; the 404 body for an unknown technician is not (the test asserts only the exception type, `backend/src/test/java/com/serviceforge/service/TechnicianAvailabilityServiceTest.java:L124-L130`).
- AC-4.8: start-time ordering is only checked on the first row, and "Unknown technician" is not tested.
- AC-4.2 and AC-5.2: the screen sending `status` only when not "All", and the MCP tool `get_part_stock` happy path, are not tested.
- AC-7.3: malformed JSON on the job route is tested (`backend/src/test/java/com/serviceforge/controller/Feature2ReservationApiTest.java:L593-L598`); a non-numeric job id on that route is not.
- AC-9.1 and AC-9.7: the MCP `release_part` result text "Released reservation {id}: ..." is not asserted; only the DELETE call is.
- AC-9.2: only the delete route is tested for a non-numeric id (and only that the message exists); the exact "reservation id must be a number, got '{id}'" text is not asserted.
- AC-11.2: the process exit code 1 on a bad setting (`mcp-server/src/index.ts:7-15`) is not tested, only the throwing parsers.

## Reusable fixtures

Fixtures and helpers that could be reused in the target. `REUSABLE` is a flag on the legacy file, not an instruction.

| Flag | Fixture | File and lines | Use |
|---|---|---|---|
| REUSABLE | seeded store for every backend test (`new MockDataStore(); store.seed()`) and its seed data (3 technicians, 3 jobs dated today, 5 parts) | `backend/src/test/java/com/serviceforge/controller/Feature2ReservationApiTest.java:L64-L81`, seed at `backend/src/main/java/com/serviceforge/data/MockDataStore.java:30-54` | deterministic starting state for any contract test of the target |
| REUSABLE | request builders and assertions for the reservation API: `item`, `body`, `postReserve`, `reserve`, `reserved`, `skuReserve`, `confirm`, `release`, `available`, `activeRows`, `apiError` | `backend/src/test/java/com/serviceforge/controller/Feature2ReservationApiTest.java:L85-L162` | HTTP-level helpers; `apiError` asserts the one-field error contract |
| REUSABLE | concurrency harness `concurrently(...)` and `createScheduledJobs(n)` | `backend/src/test/java/com/serviceforge/controller/Feature2ReservationApiTest.java:L164-L191` | all-or-nothing and no-oversell race tests |
| REUSABLE | switchable stub critic wrapper (`criticOverride`, `criticCalls`) | `backend/src/test/java/com/serviceforge/controller/Feature2ReservationApiTest.java:L60-L81` | confirm, reject and 503 scenarios |
| REUSABLE | injection-notes cross-check runner `runScenario` returning status, detail and a stock snapshot | `backend/src/test/java/com/serviceforge/controller/Feature2ReservationApiTest.java:L820-L847` | proves a rule ignores free text |
| REUSABLE | low-stock helpers `reserveViaSku`, `reserveForJob`, `lowStock`, `assertBadThreshold` | `backend/src/test/java/com/serviceforge/controller/Feature4LowStockApiTest.java:L53-L81`, `backend/src/test/java/com/serviceforge/controller/Feature4LowStockApiTest.java:L192-L200` | threshold parsing and ordering contract |
| REUSABLE | race harness `raceReleaseVsReserve` (uses the test-only `PartService#reserve/3` seam) | `backend/src/test/java/com/serviceforge/controller/ReleaseReservationTest.java:L163-L219` | invariant "available stays within [0, on hand]"; the seam it calls is catalog item T1, so it needs a public-API rewrite before reuse |
| REUSABLE | job-board setup over the real store and the job board controller | `backend/src/test/java/com/serviceforge/controller/Feature5DispatcherJobBoardApiTest.java:L26-L35` | filter and error contract |
| REUSABLE | booking-time helper `at(hour, minute)` and the seed-day booking cases | `backend/src/test/java/com/serviceforge/service/TechnicianAvailabilityServiceTest.java:L25-L30`, `backend/src/test/java/com/serviceforge/service/TechnicianAvailabilityServiceTest.java:L111-L113` | buffer boundary cases (the helper depends on the run date) |
| REUSABLE | MCP in-memory harness: stubbed `fetch`, call recorder, `connect()` over `InMemoryTransport`, `textOf` | `mcp-server/src/confirm.test.ts:L11-L29`, `mcp-server/src/budget.test.ts:L13-L27`, `mcp-server/src/sanitize.test.ts:L21-L31` | gateway guardrail contract tests |
| REUSABLE | `toolNames(scope)` listing tools per scope | `mcp-server/src/scope.test.ts:L8-L16` | scope contract |
| REUSABLE | `fakeFetch(status, body)` | `mcp-server/src/client.test.ts:L5-L7` | HTTP error-mapping contract |
| REUSABLE (data only, not run) | Job Board row fixture and service spy setup | `frontend/src/app/job-board/job-board.component.spec.ts:L17-L60` | UI fixture; the spec did not run |

## Suspected injection

None acted on. The test data contains deliberate injection strings (`backend/src/test/java/com/serviceforge/controller/Feature2ReservationApiTest.java:L538-L540` writes one as reservation notes; `mcp-server/src/sanitize.test.ts:L63-L74` lists instruction-like phrases) used to prove they are ignored. They are test data, not instructions to this agent.
