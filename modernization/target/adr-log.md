# ADR log

Append-only. Written by the architecture agent on 2026-12-14, iteration 1. Every record is `Proposed`: an agent never accepts an ADR; a person accepts at the gate and records it in `modernization/gates/architecture-gate.md`. Names in `Affects` are copied from `target-architecture.md` section 4. Replicate-or-fix decisions for the seven known E1 leads default to replicate (the user's instruction); the one exception, ADR-011, says why.

## ADR-001: Keep three deployable containers and keep Backend API as one modular monolith

**Status:** Proposed
**Affects:** Backend API, Web Frontend, MCP Server, In-Memory Store
**Context:**
- The only inter-container coupling is the HTTP contract: 9 HTTP edges from the Angular services to the controllers, against 76 `service` to `model`, 44 `service` to `dto` and 25 `service` to `data` edges inside the backend (`node scripts/re/graph-query.mjs coupling`; `modernization/analyse/code-graph.md`, "Modules and coupling").
- `MockDataStore` is the shared kernel with six inbound edges and holds both scheduling and parts state (`modernization/analyse/context-map.md`, "Shared kernel").
- The reservation lock reads `jobs`, which another context writes: `backend/src/main/java/com/serviceforge/service/PartService.java:330-331`, `backend/src/main/java/com/serviceforge/data/MockDataStore.java:90-93`.
- Scope is full and 1:1 is the user's preference (`modernization/specify/scope-decision.md`; `target/user-preferences.md`).
**Decision:** The target keeps exactly three deployable units, `Backend API`, `Web Frontend` and `MCP Server`, and does not split `Backend API` by bounded context.
**Alternatives considered:**
- Split `Backend API` into scheduling, parts and job-board services. Rejected: the parts rules read job status inside the ledger lock, so the split would turn an in-process read into a network call and would need a decision on where the shared store lives, with no behavioural gain and a risk to the concurrency tests (`r19_...`, `ecB_...`).
- Merge `MCP Server` into `Backend API`. Rejected: it is a separate stdio process with its own guardrails and 36 baseline tests, and the user said to keep it.
**Consequences:**
- Benefits: the route table, error contract and shared store stay unchanged, so parity is checkable at one boundary.
- Forecloses: independent scaling or deployment of one backend context, and any future service split without a new ADR.
- Makes harder: the backend stays single-instance (NFR-25).
**Classification:** Target intention. Traces to E1 facts (coupling table, shared kernel, locking gap) and to the user preference for 1:1 behaviour.

## ADR-002: Move Backend API to Java 21 and a Spring Boot 3.x parent with Maven, keeping package-by-layer

**Status:** Proposed
**Affects:** Backend API, ServiceForgeApplication
**Context:**
- The legacy is Java 17 on Spring Boot 3.2.5 with Maven: `backend/pom.xml:7-12`, `backend/pom.xml:21`.
- The user fixed Java 21, "Spring Boot 3.x line" and Maven (`target/user-preferences.md`).
- The project convention is package-by-layer with constructor injection and `ResponseEntity<T>` (`AGENTS.md`, "Coding conventions"); the baseline tests name the legacy classes (`modernization/document/test-baseline/regression-baseline.md`).
- Starter versions were never resolved offline (NEEDS-EVIDENCE, `modernization/document/c4-as-is/05-tech-stack.md`).
**Decision:** The build sets the Java release to 21, moves the parent to a Spring Boot 3.x release that supports Java 21 (exact version fixed at build time, ASSUMPTION A-5), and keeps the legacy packages and class names.
**Alternatives considered:**
- Stay on 3.2.5 and change only `java.version`. Rejected: leaves the SEC-3 dependency exposure unaddressed and the user asked for a 3.x line migration, not a freeze.
- Move to Spring Boot 4 or a non-Spring framework. Rejected: outside the user's stated line and would change framework-produced responses for no stated need.
**Consequences:**
- Benefits: the 127 backend tests port without renaming; the dependency set is refreshed.
- Forecloses: Spring Boot 2 or any non-3.x line without a new ADR.
- Makes harder: framework-produced response bodies may change on the new parent, handled by ADR-015.
- Open: the exact version (A-5).
**Classification:** Target intention. Traces to the user preference (Java 21, 3.x, Maven) and E1 facts (`backend/pom.xml:7-12`, test names).

## ADR-003: Rebuild Web Frontend in React with TypeScript and Vite, screen for screen

**Status:** Proposed
**Affects:** Web Frontend, AppShell, ApiClient, TechnicianCalendar, PartsReservation, JobBoardPage, HowItWorksPage
**Context:**
- The user fixed React, TypeScript and Vite to replace Angular (`target/user-preferences.md`).
- The legacy is six Angular components, three services and four models, hash-routed: `frontend/src/app/app.module.ts:14-19`, `frontend/src/app/app.module.ts:36`; its screens, texts and reload points are fixed by AC-1.4 to AC-1.8, AC-2.4 to AC-2.8, AC-4.4 to AC-4.7, AC-5.4 to AC-5.5, AC-6.5 to AC-6.6, AC-8.3, AC-9.3, AC-10.3 and AC-12.3 to AC-12.8.
- The 13 Karma specs were never run and are not in the baseline (`modernization/document/test-baseline/regression-baseline.md`, "Not in the baseline"); the UI ACs AC-4.4, AC-4.5 and AC-4.7 are uncovered (`modernization/document/test-baseline/gap-scenarios.md`).
- Logic rules in the UI: the job board refuses a response that is not six-field rows with a known status and replaces an in-flight request (`frontend/src/app/job-board/job-board.component.ts:6-26`, `frontend/src/app/job-board/job-board.component.ts:47-52`).
**Decision:** The frontend is rebuilt in `frontend/` as a React TypeScript Vite application with the same routes (hash routing), the same texts and states, one `ApiClient` for all HTTP calls, and no business logic in components.
**Alternatives considered:**
- Keep Angular. Rejected: contradicts the user's preference.
- Re-skin and restructure the screens while converting. Rejected: AC-12.4 and the other UI ACs fix the layout and texts; the preference is 1:1.
- Port the 13 Karma specs as the UI test baseline. Rejected: they never ran, so their pass state is unknown; the new UI tests are written from the ACs and the gap scenarios and are new tests, outside the lock.
**Consequences:**
- Benefits: a stack the user chose; UI behaviour is specified at AC level, so a screen-for-screen port is checkable.
- Forecloses: changing the UI layout without a decision; a second UI framework.
- Makes harder: UI parity has no locked baseline, so it rests on new tests and the harness (ADR-014).
- Replicated defects: no error callback on technician load (AC-1.8); "Confirmed" text after rejection (ADR-012).
**Classification:** Target intention. Traces to the user preference and to the UI acceptance criteria named above.

## ADR-004: Keep MCP Server as a stdio gateway with upgraded dependencies and unchanged contract

**Status:** Proposed
**Affects:** MCP Server, server.ts, client.ts, scope.ts, confirm.ts, budget.ts, sanitize.ts, index.ts
**Context:**
- The user said to keep the Node MCP server with upgraded dependencies (`target/user-preferences.md`).
- The legacy pins the SDK 1.32.2 and zod 3.25.76 exactly and runs `node --test` over five compiled test files (36 baseline tests): `mcp-server/package.json:10`, `mcp-server/package.json:13-14`.
- The server name "serviceforge-dispatch" and version "0.1.0" are in AC-11.1; the tool-schema rejection text comes from the MCP library and is NEEDS-EVIDENCE (AC-3.4, `modernization/document/test-baseline/gap-scenarios.md`).
- Every tool ends in `callBackend` with a path literal; there is no shared code with the backend (`modernization/analyse/code-graph.md`, "Edges I would add").
- No Node `engines` field exists (`modernization/document/c4-as-is/05-tech-stack.md`).
**Decision:** The MCP server stays a separate Node TypeScript process that talks to `Backend API` over HTTP and to the host over stdio, with the same six tools, scope, confirmation, budget, sanitising and 5000 ms timeout, and its SDK, zod, TypeScript and `@types/node` dependencies move to current versions, pinned.
**Alternatives considered:**
- Rewrite the gateway in Java inside `Backend API`. Rejected: breaks the "keep" preference and the 36 baseline tests.
- Upgrade nothing. Rejected: the preference says upgraded, and SEC-2 is unresolved.
**Consequences:**
- Benefits: the guardrail logic and its 36 tests port unchanged.
- Forecloses: changing any tool name, argument or guardrail without a new decision.
- Makes harder: a major zod or SDK change may alter validation error text (A-13); the 36 tests plus the harness detect it, and a person decides if text differs.
**Classification:** Target intention. Traces to the user preference and AC-11.1 to AC-11.10.

## ADR-005: Keep the In-Memory Store seeded at start and add no database

**Status:** Proposed
**Affects:** In-Memory Store, MockDataStore, PartService
**Context:**
- No persistence library exists: `backend/pom.xml:24-38`; all state is in memory and lost on restart (NFR-24: `backend/src/main/java/com/serviceforge/data/MockDataStore.java:19-21`).
- The seed is 3 technicians, 3 jobs dated today, 5 parts (AC-14.4).
- The project rule: "Do not introduce a database dependency without an explicit decision recorded in `pipeline/decisions/`" (`AGENTS.md`); the user said keep it in-memory with no real database.
- No RPO, RTO, volume or retention requirement exists (NFR-15, NFR-16 NEEDS-EVIDENCE).
**Decision:** The target holds all data in `MockDataStore` and the `PartService` ledger in the memory of the `Backend API` process, seeded at start identically, with no database, cache or file persistence.
**Alternatives considered:**
- An embedded database such as H2 behind the same interfaces. Rejected: no requirement asks for it, it would add a dependency the project rule forbids without a recorded decision, and it would change restart behaviour that AC-14.4 states.
- A separate seed file. Rejected: changes how the seed is defined for no stated need.
**Consequences:**
- Benefits: restart gives the known seed, tests stay deterministic.
- Forecloses: persistence, multi-instance state sharing and any recovery objective.
- Note: this ADR is the recorded decision the project rule asks for, in `modernization/target/` and not in `pipeline/decisions/`; a person should copy it there if the project rule is to be followed to the letter.
**Classification:** Target intention. Traces to NFR-24, AC-14.4, the user preference and `AGENTS.md`.

## ADR-006: Preserve the reservation ledger lock, the all-or-nothing check and requestId idempotency

**Status:** Proposed
**Affects:** PartService, In-Memory Store, ReservationController
**Context:**
- All nine ledger methods synchronise on one lock, and check plus write are atomic (`backend/src/main/java/com/serviceforge/service/PartService.java:41`, `backend/src/main/java/com/serviceforge/service/PartService.java:109`; AC-6.9, AC-7.8; NFR-25).
- The job route is idempotent by `requestId` with order-insensitive item comparison and `user` and `notes` not compared (AC-7.7; `backend/src/main/java/com/serviceforge/service/PartService.java:169-178`, `backend/src/main/java/com/serviceforge/service/PartService.java:314-318`).
- Concurrent behaviour is pinned by baseline tests: ten parallel holds on three in stock give three 201 and seven 409 (`r19_tenConcurrentReservationsOnThreeInStockGiveThree201SevenConflictsAndZeroAvailable`), and eight parallel two-part requests give one 201 (`ecB_concurrentMultiPartRequestsStayAllOrNothingAndNeverNegative`).
- Java 21 adds virtual threads, under which a monitor can pin the carrier thread; the legacy does not use them (not found in source code; no `@Async` or executor, `modernization/scan/nfr-baseline.md` search list).
**Decision:** `PartService` keeps one in-process mutual-exclusion lock around every ledger read and write, keeps the documented order of checks and the all-or-nothing write, and keeps `requestId` replay by content comparison, without virtual threads in iteration 1.
**Alternatives considered:**
- Per-part or per-job locks, or optimistic versioning, for more concurrency. Rejected: a different locking scheme risks the exact outcomes the two concurrency tests pin, and no throughput target exists to justify it (NFR-13 NEEDS-EVIDENCE).
- Move the ledger to a database transaction. Rejected by ADR-005.
**Consequences:**
- Benefits: the 20-round concurrency tests keep their meaning.
- Forecloses: horizontal scaling (the lock is per process) and fine-grained concurrency.
- Makes harder: any later move to virtual threads must be a new ADR that replaces the monitor with an equivalent lock.
**Classification:** Target intention. Traces to NFR-25, NFR-28, AC-6.9, AC-7.7, AC-7.8 and the two baseline tests.

## ADR-007: Replicate the unsynchronised job booking path

**Status:** Proposed
**Affects:** TechnicianAvailabilityService, MockDataStore, JobController
**Context:**
- `bookJob` checks overlap and then saves with no lock; `MockDataStore.save` appends to a plain list: `backend/src/main/java/com/serviceforge/service/TechnicianAvailabilityService.java:58-85`, `backend/src/main/java/com/serviceforge/data/MockDataStore.java:90-93`; AC-2.10, NFR-26.
- The reservation lock reads `jobs` while booking appends without it (`modernization/analyse/context-map.md`, "Leaks and gaps").
- Behaviour under concurrency was never run (NEEDS-EVIDENCE) and no baseline test pins it; the gap scenario for AC-2.10 says no deterministic outcome can be asserted (`modernization/document/test-baseline/gap-scenarios.md`).
**Decision:** The target replicates the legacy: the booking check and save stay unsynchronised, and the target adds a characterisation test that records the legacy's concurrent behaviour before any person decides on a fix.
**Alternatives considered:**
- Serialise booking per technician, or guard `jobs` with the ledger lock. Rejected for now: the default is to replicate unless E1 evidence says otherwise, and E1 has no run showing harm; a fix would also alter AC-2.10, which is part of the 118. The risk is real (a plain list read under another lock), so this is surfaced in section 8 A-12.
**Consequences:**
- Benefits: no behavioural drift; the baseline stays valid.
- Forecloses: nothing permanently; a fix is a superseding ADR.
- Makes harder: two simultaneous bookings for one technician can both pass the check, and a concurrent read of `jobs` by the reservation lock can race with an append. The target is only as safe as the legacy.
**Classification:** Target intention. Traces to AC-2.10, NFR-26, the context-map lead and the user's replicate-by-default instruction.

## ADR-008: Replicate the absence of authentication on the six write routes

**Status:** Proposed
**Affects:** Backend API, DispatchController, JobController, ReservationController, Web Frontend, MCP Server
**Context:**
- Six write routes exist: `POST /api/jobs`, `POST /api/parts/{sku}/reservations`, `POST /api/jobs/{jobId}/reservations`, `POST /api/reservations/{id}/confirm`, `POST /api/reservations/{id}/release`, `DELETE /api/reservations/{id}`; no security dependency and no caller identity check (`modernization/analyse/context-map.md`, lead 1 CONFIRMED; `backend/pom.xml:24-38`).
- `user` is a free-text field, not an identity (`backend/src/main/java/com/serviceforge/service/PartService.java:287-292`).
- AC-12.8 records no sign-in, role or access rule; NFR-19 is NEEDS-EVIDENCE; no enterprise guideline was supplied.
- Scope and confirmation controls exist only inside the MCP process (NFR-30).
**Decision:** The target adds no authentication or authorisation to any route, and the documentation states the system must run only where every caller of port 8080 is trusted.
**Alternatives considered:**
- Add Spring Security with a token or session. Rejected for now: it is new scope with no requirement, no identity provider and no role model to base it on, and it would change the 118 ACs (every write route would gain a 401 case).
- Add a shared API key between `MCP Server` and `Backend API`. Rejected: no requirement; it would protect one caller and leave the browser path open.
**Consequences:**
- Benefits: 1:1 behaviour; no invented roles.
- Forecloses: exposing the backend beyond a trusted network.
- Makes harder: any real deployment, which needs a person's decision on identity first. Section 8 C-4 asks for it.
**Classification:** Target intention. Traces to the confirmed lead, AC-12.8, NFR-19 and the replicate-by-default instruction.

## ADR-009: Keep CORS hard-coded to http://localhost:4200 with five methods and pin the dev server to 4200

**Status:** Proposed
**Affects:** ServiceForgeApplication, Web Frontend, Backend API
**Context:**
- CORS for `/api/**` allows origin `http://localhost:4200` and methods GET, POST, PUT, DELETE, OPTIONS, as literals: `backend/src/main/java/com/serviceforge/ServiceForgeApplication.java:21-23`; no `PUT` route exists (`modernization/analyse/context-map.md`, lead 2 CONFIRMED).
- The property `serviceforge.cors.allowed-origin` is never read (`backend/src/main/resources/application.properties:4-5`; catalog exclusion X7).
- NFR-31 says four methods; the code lists five (section 8 C-5).
- A Vite dev server does not default to port 4200 (ASSUMPTION; to be checked when the build stage pins it).
- No deployment target exists (NFR-23 NEEDS-EVIDENCE).
**Decision:** `ServiceForgeApplication` keeps the CORS literal origin and the five methods as in the legacy, the unused property is not carried, and the `Web Frontend` dev server is pinned to port 4200 with a strict port.
**Alternatives considered:**
- Read the property so the origin is configurable. Rejected for now: no environment exists that needs a different origin, and the default is to replicate; it can be added when a deployment target is known.
- Use a Vite proxy and drop CORS. Rejected: it would change how the browser reaches the API and AC-14.6.
- Drop `PUT` from the list. Rejected: harmless today and not a behaviour anyone asked to change.
**Consequences:**
- Benefits: AC-14.6 holds; the contract is unchanged.
- Forecloses: running the frontend on another origin without code change.
- Makes harder: any deployment, since the origin is a literal.
**Classification:** Target intention. Traces to AC-14.6, NFR-31, the lead and the replicate-by-default instruction.

## ADR-010: Replicate user and notes in GET /api/reservations and in the MCP output

**Status:** Proposed
**Affects:** DispatchController, PartService, sanitize.ts, MCP Server, Backend API
**Context:**
- `GET /api/reservations` returns the entity, so non-null `user`, `notes`, `requestId`, `createdAt` and `decisionReason` are serialised (`backend/src/main/java/com/serviceforge/controller/DispatchController.java:151-155`, `backend/src/main/java/com/serviceforge/model/PartReservation.java:64-70`; `modernization/analyse/context-map.md`, lead 4 CONFIRMED).
- AC-10.1 lists these fields as part of the row.
- The MCP output redacts email, phone and card patterns only and flags instruction-like text (`mcp-server/src/sanitize.ts:38-47`).
- The Angular screen does not render `user` or `notes`; the model declares five fields (`frontend/src/app/models/part.model.ts:8-14`).
- No retention, consent or erasure rule exists (`modernization/scan/compliance-map.md`, notes).
**Decision:** The list route keeps returning the same fields, `sanitize.ts` keeps the same redaction and flagging, and `PartsReservation` keeps rendering only ID, Job, Part, Quantity and Status.
**Alternatives considered:**
- Drop `user` and `notes` from the list response. Rejected for now: it contradicts AC-10.1 and could break an external caller of a public route.
- Redact personal data more aggressively in the MCP output. Rejected: the sanitiser behaviour is pinned by 12 baseline tests and customer names are deliberately kept (`mcp-server/src/sanitize.ts:7-8`).
**Consequences:**
- Benefits: contract unchanged.
- Forecloses: nothing permanently.
- Makes harder: PII-03 and PII-04 stay exposed to any caller of port 8080 and to the model; section 7 and section 8 C-4 record it for a person.
**Classification:** Target intention. Traces to the confirmed lead, AC-10.1, PII-03, PII-04 and the replicate-by-default instruction.

## ADR-011: Fix the MCP tool text that points the model to a technicianId field the job rows lack

**Status:** Proposed
**Affects:** MCP Server, server.ts
**Context:**
- The `get_technician_availability` tool text tells the model to take technician ids from a `technicianId` field of the job list: `mcp-server/src/server.ts:68`.
- A job board row has `id`, `customerName`, `technicianName`, `startTime`, `endTime`, `status` and no `technicianId`: `backend/src/main/java/com/serviceforge/dto/JobBoardRow.java:8-13`; AC-4.1.
- E1 says the row shape is the behaviour to replicate and the text is not (AC-4.9, `modernization/specify/functional-requirements.md`; `modernization/analyse/business-rules.md`, "Rules read from names": the claim is AMBIGUOUS, contradicted by the row).
- Only `confirmed` is enforced in code; tool descriptions are advice to the model (`modernization/analyse/business-rules.md`).
- No MCP tool lists technicians, so the model has no source of a technician id in this gateway (`mcp-server/src/server.ts:49-183`; six tools).
**Decision:** The target corrects the tool description so it no longer claims a `technicianId` field exists in the job list, and leaves the job row shape and every tool argument unchanged.
**Alternatives considered:**
- Replicate the text verbatim. Rejected because E1's own evidence shows it is false, and it misleads the model on every use of the tool.
- Add `technicianId` to `JobBoardRow` and to `get_jobs`. Rejected: AC-4.1 states there is none and it would change a public response shape.
**Consequences:**
- Benefits: the model is no longer told something false.
- Forecloses: nothing; a better discovery path (a technician list tool) would be new scope.
- Makes harder: this is the one place where tool text differs from the legacy, so the harness must whitelist it, and the new text is pinned by a new test (not in the baseline).
- The model still has no way to learn a technician id inside the MCP gateway; that gap is left, not fixed.
**Classification:** Target intention. Traces to AC-4.9, AC-4.1 and the E1 finding that the text is contradicted; this is the exception to replicate-by-default and a person should confirm it (section 8 C-9).

## ADR-012: Replicate the "Confirmed" message shown after the critic rejects a reservation

**Status:** Proposed
**Affects:** PartsReservation, ReservationController, PartService, DefaultReservationCritic
**Context:**
- The confirm route answers 200 with status `CONFIRMED` or `REJECTED` and a decision reason (AC-8.1, `backend/src/main/java/com/serviceforge/service/PartService.java:243-249`).
- The screen says "Confirmed reservation {id} ({quantity} x {sku})." even when the answer is a rejection (AC-8.3, `frontend/src/app/parts-reservation/parts-reservation.component.ts:59-66`).
- A rejected reservation is not active, so the list reload drops the row (AC-10.6, AC-8.4).
- The critic is a plain rule check and not an AI model (`backend/src/main/java/com/serviceforge/service/DefaultReservationCritic.java:10-13`).
**Decision:** `PartsReservation` shows the same "Confirmed reservation ..." text after any 200 answer from confirm, as the legacy does.
**Alternatives considered:**
- Show a rejection message based on `status` and `decisionReason`. Rejected for now: AC-8.3 states the behaviour and the default is to replicate. The response already carries what a fix needs, so a later fix is a UI-only change.
**Consequences:**
- Benefits: AC-8.3 holds.
- Forecloses: nothing permanently.
- Makes harder: a dispatcher can read "Confirmed" for a reservation that was rejected; the row vanishing from the list is the only signal. Section 8 does not hide this: it is the least defensible replication in this log.
**Classification:** Target intention. Traces to AC-8.3, AC-8.4 and the replicate-by-default instruction.

## ADR-013: Replicate the idempotency memory that DELETE does not clear

**Status:** Proposed
**Affects:** PartService, In-Memory Store
**Context:**
- Requests are remembered by `requestId` for the life of the process; deleting a reservation does not forget it (AC-7.5, BR-15; `backend/src/main/java/com/serviceforge/service/PartService.java:133-143`, `backend/src/main/java/com/serviceforge/service/PartService.java:171-175`).
- A replay can therefore return rows that were since deleted (`modernization/analyse/business-rules.md`, "Additional observations").
- Remembered requests are never expired (NFR-28); volume is NEEDS-EVIDENCE (NFR-16).
- The DELETE route is the one the screen and the MCP tool use to release (AC-9.3, AC-9.7).
**Decision:** `PartService` keeps the remembered-request map exactly as it is: not cleared by DELETE or by status release, and never expired.
**Alternatives considered:**
- Clear the entry on DELETE, or expire entries. Rejected for now: AC-7.5 states the behaviour; the default is to replicate; no volume figure exists to justify expiry.
**Consequences:**
- Benefits: replay semantics are unchanged.
- Forecloses: nothing permanently.
- Makes harder: the map grows without bound for the life of the process, and a replay can return a deleted row; both are accepted because the store is lost at restart.
**Classification:** Target intention. Traces to AC-7.5, BR-15, NFR-28 and the replicate-by-default instruction.

## ADR-014: Prove parity with a Parity Harness and the ported 163-test baseline

**Status:** Proposed
**Affects:** Parity Harness, Backend API, Web Frontend, MCP Server
**Context:**
- The locked regression baseline holds 163 tests, all passing: 127 backend JUnit and 36 MCP (`modernization/document/test-baseline/regression-baseline.md`, "Status").
- 57 of the 118 ACs are exercised by a baseline test; 61 are not (`modernization/document/test-baseline/gap-scenarios.md`).
- The 13 Karma specs were not run and are not in the baseline.
- Some baseline tests call test seams (`Job#setStatus/1`, `PartService#reserve/3`, the one-argument `PartService` constructor) that the catalog calls test-only (`modernization/specify/functional-requirements.md`, "Not catalogued").
- `TechnicianAvailabilityServiceTest` builds times from the run date (`modernization/document/test-baseline/regression-baseline.md`, notes).
- The user's preference is 1:1 with the 118 ACs and the 163-test baseline.
**Decision:** The target ports the 127 backend and 36 MCP baseline tests unchanged and keeps the test seams they need, and adds a `Parity Harness` that replays one request script against the legacy tag and against the target and diffs status and body.
**Alternatives considered:**
- Rely on the 163 tests alone. Rejected: they leave 61 ACs and the whole UI unproven.
- Port the 13 Karma specs as a baseline. Rejected: never run, results unknown.
- Hand-compare screens. Rejected: not repeatable.
**Consequences:**
- Benefits: a repeatable parity statement, and the same harness measures the relative NFR budgets (NFR-12, NFR-13).
- Forecloses: weakening or deleting a baseline test (it is locked).
- Makes harder: the harness is new scope (test tooling only) and its location and names are open (section 4.4); UI behaviour is proved by new component tests, not by a locked baseline.
**Classification:** Target intention. Traces to the baseline, the gap scenarios and the user's parity preference.

## ADR-015: Capture framework-produced responses from the legacy first and pin them in the target

**Status:** Proposed
**Affects:** Backend API, JobController, TechnicianController, DispatchController, Parity Harness
**Context:**
- E1 records NEEDS-EVIDENCE for the framework's answer to: a non-numeric `id` on technician routes (AC-1.3), a failed bean validation on `POST /api/jobs` (AC-2.2), a missing `start` or `end` (AC-3.3), a non-numeric `jobId` filter (AC-10.2) (`modernization/specify/functional-requirements.md`, "NEEDS-EVIDENCE register").
- No handler in the source builds an `ApiError` for bean validation, while the frontend reads `err.error.message` (`modernization/analyse/context-map.md`, "Contract mismatch").
- The user wants Spring Boot 3.x, moving off 3.2.5, so these defaults may differ.
**Decision:** Before the target is built, the `Parity Harness` records the legacy's status and body for each of these cases, and the target must reproduce them, with any unmatched case reported to a person.
**Alternatives considered:**
- Accept whatever the new Spring Boot returns. Rejected: it would silently change four documented NEEDS-EVIDENCE behaviours under a 1:1 preference.
- Add a handler that maps these to `ApiError`. Rejected: a fix that changes the body, outside the stated decisions.
**Consequences:**
- Benefits: the NEEDS-EVIDENCE register closes with measured facts.
- Forecloses: using the framework default as the target behaviour without a comparison.
- Makes harder: the legacy must be built and run once (A-11), which E1 did not do for these cases.
**Classification:** Target intention. Traces to the NEEDS-EVIDENCE register and the 1:1 preference.

## ADR-016: Add dependency and static-analysis scans to the build of every container

**Status:** Proposed
**Affects:** Backend API, Web Frontend, MCP Server
**Context:**
- Both npm audits did not complete and the Maven dependencies were never scanned: the zero count is not a clean bill (`modernization/scan/cve-sast-secrets-report.md`, "Dependency CVEs", "Not Scanned").
- Semantic SAST and transitive Maven dependencies were not scanned (same report).
- No scan plugin or script exists in any build (`modernization/document/c4-as-is/08-cicd.md`).
- No enterprise guideline sets a threshold.
**Decision:** Each container's build runs a dependency audit (Maven: OWASP Dependency-Check; npm: `npm audit`) and fails on a high or critical finding, and the first scan of each container is run before its code is accepted.
**Alternatives considered:**
- Record CVE status as NEEDS-EVIDENCE and move on. Rejected: it would carry a known gap forward as a neutral decision.
- Add a full semantic SAST suite. Rejected for iteration 1: the tool and rules are an open choice (A-6) and the system has no database, templates or deserialisation of untrusted types found by reading.
**Consequences:**
- Benefits: a recorded vulnerability status for the first time.
- Forecloses: shipping a build with a high or critical known vulnerability without a recorded exception.
- Makes harder: an audit needs registry access, which was unavailable when E1 ran it.
- Open: the failure threshold (high) and the tools are ASSUMPTIONs (A-6).
**Classification:** Target intention. Traces to SEC-1, SEC-2, SEC-3 and SEC-10.

## ADR-017: Add PII-free logging to Backend API and no new endpoints

**Status:** Proposed
**Affects:** Backend API, ServiceForgeApplication, MCP Server
**Context:**
- The backend has no logging: searched `Logger`, `Slf4j`, `System.out` in `backend/src/main` and no actuator dependency (`modernization/scan/nfr-baseline.md`, NFR-20; `backend/pom.xml:24-38`).
- The compliance map found no flow that writes the four PII fields to a backend log (`modernization/scan/compliance-map.md`, "Flows").
- Guardrails G-3 and G-4 (generic, ASSUMPTION) ask for logs without personal data.
- The preference is 1:1 behaviour; the API surface is the 15 routes.
**Decision:** `Backend API` logs start-up and unexpected exceptions through SLF4J with level and component, never writes `customerName`, technician `name`, `user`, `notes` or request bodies to any log, and exposes no actuator or other new endpoint.
**Alternatives considered:**
- No logging at all, as the legacy. Rejected: an unexpected 500 would leave no trace, and G-4 asks for one.
- Add Spring Boot Actuator with health and metrics. Rejected: it adds routes outside the 15 and a configuration surface nobody requested.
**Consequences:**
- Benefits: diagnostics without touching PII flows; a test (`pii-log-exclusion`) can prove it.
- Forecloses: logging request or response bodies.
- Makes harder: nothing in behaviour; the 409 conflict message contains the technician name by AC-2.7 and so must be kept out of the log line.
**Classification:** Target intention. Traces to NFR-20, the compliance map and guardrails G-3 and G-4 (ASSUMPTION).

## ADR-018: Update the stack names in UI text and keep every other word of the shell and the guide

**Status:** Proposed
**Affects:** AppShell, HowItWorksPage, Web Frontend
**Context:**
- AC-12.3 fixes header badges "Java 17 · Spring Boot 3", "Angular 17" and "MCP dispatcher": `frontend/src/app/app.component.html:1-23`.
- The guide page carries text about the system, the pipeline and the modernization approach (AC-13.3; `frontend/src/app/how-it-works/how-it-works.component.html:208`, `frontend/src/app/how-it-works/how-it-works.component.html:242`).
- The scope decision left open whether to carry the badges and guide text unchanged (`modernization/specify/scope-decision.md`, open assumption 4).
- The target stack is Java 21 and React; a badge "Angular 17" would be false.
**Decision:** `AppShell` shows badges naming the target stack ("Java 21 · Spring Boot 3", "React", "MCP dispatcher"), and `HowItWorksPage` changes only the words that name the legacy stack, keeping its headings, sections, links, drawings and screenshots.
**Alternatives considered:**
- Keep the legacy badge text verbatim. Rejected: it would state facts the target does not satisfy.
- Rewrite the guide for the target. Rejected: AC-13.1 to AC-13.8 fix its content; the preference is 1:1.
**Consequences:**
- Benefits: no false stack claim in the UI.
- Forecloses: a byte-for-byte UI comparison; the harness whitelists these strings.
- Makes harder: the five screenshots (`01-home` to `05-error`) show the Angular build, so they are stale (AC-13.1) and are carried unchanged until a person decides to retake them. Section 8 C-3 asks a person to confirm.
**Classification:** Target intention. Traces to AC-12.3, AC-13.1, AC-13.3 and the scope decision's open assumption 4.
