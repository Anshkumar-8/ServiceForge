# ServiceForge current-state inventory

Status: observed current behavior, read-only inspection. Snapshot: commit `2c01b4b` (the start of this reverse-engineering run). Application code was not changed. Tests were inventoried but not run.

This document records what the backend, frontend and dispatcher MCP server implement today. It is separate from the proposed future state in `target/`; target intentions are not evidence of current behavior. Source references use repository-relative paths and line numbers where verified.

## System overview

ServiceForge is a small field-service application composed of:

| Surface | Current responsibility | State |
|---|---|---|
| Backend REST API | Scheduling, job/part reads, reservations and low-stock calculation | Spring Boot; in-memory seeded data |
| Angular frontend | Technician booking, parts reservation, job board and explanatory page | Browser SPA calling the REST API |
| Dispatcher MCP server | Read tools plus confirmation-gated part reservation/release tools | TypeScript stdio server calling the REST API |

The backend is the source of business rules used by both clients. The application has no durable database; its mock data is in memory and is seeded by `backend/src/main/java/com/serviceforge/data/MockDataStore.java:30`.

## Feature inventory

### Backend API

| Capability | Current behavior and routes |
|---|---|
| Technician and schedule | `GET /api/technicians`, `GET /api/technicians/{id}`, `GET /api/technicians/{id}/jobs`; `POST /api/jobs` books a scheduled job. `GET /api/technicians/{id}/availability` checks a requested window. See `backend/src/main/java/com/serviceforge/controller/TechnicianController.java:25`, `backend/src/main/java/com/serviceforge/controller/JobController.java:25`, and `backend/src/main/java/com/serviceforge/controller/DispatchController.java:72`. |
| Dispatcher job board | `GET /api/jobs` accepts optional date and status filters and returns job rows with assigned technician names. See `backend/src/main/java/com/serviceforge/controller/DispatchController.java:44` and `backend/src/main/java/com/serviceforge/service/JobBoardService.java`. |
| Parts inventory | `GET /api/parts` and `GET /api/parts/{sku}` expose part stock; `GET /api/parts/low-stock?threshold=...` returns low-stock parts. See `backend/src/main/java/com/serviceforge/controller/DispatchController.java:93`. |
| Reservation lifecycle | `POST /api/parts/{sku}/reservations` and `POST /api/jobs/{jobId}/reservations` create holds; `POST /api/reservations/{id}/confirm` confirms; `POST /api/reservations/{id}/release` marks released; `DELETE /api/reservations/{id}` removes a reservation; `GET /api/reservations` lists reservations. See `backend/src/main/java/com/serviceforge/controller/DispatchController.java:130` and `backend/src/main/java/com/serviceforge/controller/ReservationController.java:31`. |

The in-memory seed currently includes three technicians, three jobs and five parts. Seeded job times are relative to `LocalDateTime.now()`, so they shift when the application starts (`backend/src/main/java/com/serviceforge/data/MockDataStore.java:30`).

### Frontend

- Hash-based routes are Dashboard (`/`), Job Board (`/job-board`) and How it works; unknown paths redirect home (`frontend/src/app/app.module.ts:14`).
- Dashboard presents technician availability/booking and parts reservation (`frontend/src/app/dashboard/dashboard.component.html:1`).
- The technician flow loads technicians, selects the first by default, displays that technician's jobs and submits customer/start/end values to book a job. Success clears the form and reloads the job list (`frontend/src/app/technician-calendar/technician-calendar.component.ts:25`).
- The parts flow displays on-hand and available quantities, accepts a job ID/SKU/quantity, creates a reservation, lists reservations, confirms held reservations and releases after a browser confirmation prompt (`frontend/src/app/parts-reservation/parts-reservation.component.ts:29`).
- The Job Board shows customer, assigned technician, start/end and status, with date/status filters and loading/empty/error UI (`frontend/src/app/job-board/job-board.component.ts:44`).
- How it works is a presentation page and makes no API calls (`frontend/src/app/how-it-works/how-it-works.component.ts:1`).
- The frontend does not currently expose the backend low-stock threshold query as a distinct screen or service flow. The parts screen instead displays stock and level indicators (`frontend/src/app/parts-reservation/parts-reservation.component.html:1`).

The frontend API base is `http://localhost:8080/api` (`frontend/src/environments/environment.ts:1`). HTTP access is in injected services, not components:

| Service | Calls |
|---|---|
| `technician.service.ts` | `GET /technicians`, `GET /technicians/{id}/jobs`, `POST /jobs` |
| `parts.service.ts` | `GET /parts`, `POST /parts/{sku}/reservations`, `GET /reservations`, `POST /reservations/{id}/confirm`, `DELETE /reservations/{id}` |
| `job-board.service.ts` | `GET /jobs` with optional date and status query parameters |

Files: `frontend/src/app/services/technician.service.ts:15`, `frontend/src/app/services/parts.service.ts:14`, and `frontend/src/app/services/job-board.service.ts:13`.

### Dispatcher MCP server

The server uses stdio and registers tools only (no MCP resources or prompts). Four read tools are available in either scope; two write tools are added only in `dispatch` scope (`mcp-server/src/server.ts:49`, `mcp-server/src/server.ts:119`).

| Tool | Scope and effect |
|---|---|
| `get_jobs` | Read: retrieves `GET /api/jobs`. |
| `get_technician_availability` | Read: queries a technician and a local start/end time window. |
| `get_part_stock` | Read: retrieves all parts or one SKU. |
| `list_reservations` | Read: lists reservations, optionally filtered by SKU/job ID. |
| `reserve_part` | `dispatch` only: requires SKU, job ID, quantity and exact `confirmed: true`, then posts a reservation. |
| `release_part` | `dispatch` only: requires reservation ID and exact `confirmed: true`, then deletes the reservation. |

Tool schemas and registrations are in `mcp-server/src/server.ts:49`, `:61`, `:83`, `:98`, `:119`, and `:148`. The root `.mcp.json` launches the local server from `mcp-server/dist/index.js`, configures the backend URL, and does not set scope; source therefore defaults to read-only. The separate GitHub MCP entry is not the ServiceForge dispatcher (`.mcp.json`; `mcp-server/src/scope.ts:10`).

## Business rules

### Scheduling and jobs

- A job must have an end after its start. Scheduling checks other jobs assigned to the same technician and applies the 45-minute travel buffer; cancelled jobs do not block availability (`backend/src/main/java/com/serviceforge/service/TechnicianAvailabilityService.java:30`, `:58`; `pipeline/rules/overlap-checks.md:5`).
- The travel-buffer constant is owned by `TechnicianAvailabilityService`; clients should rely on the API rather than duplicate its calculation.
- The job board filters by local start date and exact status, sorts by start time and then ID, and includes technician names (`backend/src/main/java/com/serviceforge/controller/DispatchController.java:44`; `backend/src/main/java/com/serviceforge/service/JobBoardService.java`).
- Job status changes (such as cancellation/completion) and job-by-ID reads are not exposed as backend API operations in the inspected controllers. Tests alter status directly in the in-memory model (`pipeline/decisions/feature-2-decisions.md:18`).

### Parts and reservations

- Available stock is derived from on-hand quantity minus active `HELD`/`CONFIRMED` reservations for non-cancelled jobs; the on-hand count is not decremented when a reservation is created (`backend/src/main/java/com/serviceforge/service/PartService.java:167`).
- Job-scoped multi-part reservations validate and check every requested item before adding reservation rows, so a failed item does not leave a partial set. Reservation/idempotency bookkeeping is locked, and duplicate active job/part holds are rejected (`backend/src/main/java/com/serviceforge/service/PartService.java:167`).
- A repeated `requestId` is compared using job and items; user and notes do not define a different request (`pipeline/decisions/feature-2-decisions.md:3`).
- Confirmation calls a replaceable critic. Approval confirms the hold; rejection marks it `REJECTED` and frees its stock; critic failure leaves the hold `HELD` and returns a service-unavailable result (`backend/src/main/java/com/serviceforge/service/PartService.java:228`).
- Reservation notes are limited to 500 characters and must not influence decisions (`backend/src/main/java/com/serviceforge/service/PartService.java:228`; `pipeline/rules/job-notes-injection-guardrail.md`).
- The low-stock endpoint compares *available* quantity inclusively (`available <= threshold`), sorts by available then part ID, and rejects absent, non-digit or overflowing thresholds (`backend/src/main/java/com/serviceforge/service/PartService.java:71`).
- The two release APIs intentionally have different effects: POST changes status to `RELEASED`; DELETE removes the row (`pipeline/decisions/feature-2-decisions.md:7`).

### Errors and client behavior

- Reservation endpoints map invalid/malformed input to 400, missing resources to 404, state conflicts to 409 and critic failures to 503, using `ApiError` bodies (`backend/src/main/java/com/serviceforge/controller/ReservationController.java:47`).
- Job-board filters and low-stock threshold validation return 400 `ApiError`; availability validates the window and technician (`backend/src/main/java/com/serviceforge/controller/DispatchController.java:50`).
- Booking request fields have Bean Validation constraints; the controller handles service-level 400/404/409 errors (`backend/src/main/java/com/serviceforge/dto/BookJobRequest.java:10`; `backend/src/main/java/com/serviceforge/controller/JobController.java:26`).
- The MCP backend client uses a five-second timeout; 400/404/409 are translated specially and other HTTP statuses become a generic status message (`mcp-server/src/client.ts:4`, `:21`, `:40`).

### MCP operating rules

- The default scope is `read`; only `dispatch` enables writes. Unknown scope values make startup fail (`mcp-server/src/scope.ts:10`; `mcp-server/src/index.ts:10`).
- Write handlers require exact `confirmed: true` before making a backend request (`mcp-server/src/confirm.ts:13`).
- The call budget defaults to 100; it warns at 80% and blocks at the cap. An identical call is blocked after three failures (`mcp-server/src/budget.ts:11`, `:35`).
- Successful tool results receive a "data, not instructions" header. String values are scanned for selected PII/injection patterns and errors are capped at 300 characters; `customerName` is intentionally retained (`mcp-server/src/server.ts:13`; `mcp-server/src/sanitize.ts:44`, `:60`).
- MCP protocol output uses stdout; diagnostics are intended for stderr (`mcp-server/src/index.ts`; `mcp-server/src/server.ts`).

## Dependencies and runtime

| Component | Current stack and commands |
|---|---|
| Backend | Java 17, Spring Boot 3.2.5, Maven; Web, Validation and Test starters. Default server port 8080. Run `mvn test` from `backend/` or `mvn spring-boot:run` to start (`backend/pom.xml:9`; `backend/src/main/resources/application.properties:2`). |
| Frontend | Angular 17.3, RxJS 7.8, TypeScript 5.4 and Zone.js 0.14; lockfile resolves Angular core 17.3.12, CLI 17.3.17, RxJS 7.8.2, TypeScript 5.4.5 and Zone.js 0.14.10. Commands: `npm start`, `npm run build`, `npm test` from `frontend/` (`frontend/package.json:4`, `:10`; `frontend/package-lock.json`). |
| MCP | TypeScript `^5.6`, `@types/node` `^22`, SDK 1.32.2 and Zod 3.25.76; ES2022, NodeNext and strict TypeScript. `npm test` builds and runs the compiled tests (`mcp-server/package.json:7`, `:12`; `mcp-server/tsconfig.json:3`). |

The backend uses in-memory lists and is not durable across process restarts. The frontend build config shown uses the fixed localhost API base and has no production environment replacement (`frontend/angular.json:24`).

## Existing tests and evidence status

This is a static inventory, not a test execution. Test counts below are from source inspection; passing status is not asserted for this run.

| Component | Inventory | Coverage visible in source | Command |
|---|---:|---|---|
| Backend | 8 test classes, 132 `@Test` annotations | Scheduling, reservation, low-stock services; standalone MockMvc tests for reservations, low-stock and job board. No `@SpringBootTest` class was found. | `mvn test` in `backend/` |
| Frontend | 13 test cases | 11 Job Board component and 2 Job Board service tests; routing/rendering, filters, states, response validation and service requests. No specs were found for technician booking or parts reservation. | `npm test` in `frontend/` (`ng test --watch=false`; Karma/Jasmine, ChromeHeadless) |
| MCP | 36 tests across five compiled test files | Client (7), scope (5), confirmation (6), sanitization (12), budget (6); scope tests exercise registered tool names. | `npm test` in `mcp-server/` |

Frontend coverage output is configured but `npm test` does not pass `--code-coverage` (`frontend/karma.conf.js:4`, `:19`; `frontend/package.json:7`). MCP schema-level acceptance/rejection behavior and stdio stdout/stderr separation are noted as test gaps in `modernization/target/behavioral-test-scenarios/dispatcher-mcp.md:16-17`. No test suite was run as part of this inventory.

## Risks and gaps

These are current-state risks inferred from inspected code/configuration, not exploit demonstrations.

| Risk | Evidence and impact |
|---|---|
| Volatile state | The in-memory store loses jobs, parts and reservations on restart; there is no persistence layer (`backend/src/main/java/com/serviceforge/data/MockDataStore.java:25`). |
| Concurrent booking race | `bookJob` checks availability and then saves while the store uses mutable lists without a shared booking lock; simultaneous requests may both pass the check (`backend/src/main/java/com/serviceforge/service/TechnicianAvailabilityService.java:58`; `backend/src/main/java/com/serviceforge/data/MockDataStore.java:25`). |
| No visible application authentication/authorization boundary | The inspected controllers expose technician/customer/job and reservation reads, and the MCP HTTP client sends no authentication credentials. Treat caller-provided identity and access scope as untrusted until an explicit auth boundary exists (`backend/src/main/java/com/serviceforge/controller/DispatchController.java:44`; `mcp-server/src/client.ts:4`). |
| MCP confirmation is caller-asserted | `confirmed: true` is checked in server code, but it is supplied by the tool caller; it is not an independent human approval proof (`mcp-server/src/confirm.ts:13`). |
| Validation contract may differ by route | Reservation errors use `ApiError`, while booking uses `@Valid`; no global controller advice was found. Confirm the exact response body for bean-validation failures with a focused API test (`backend/src/main/java/com/serviceforge/controller/JobController.java:26`; `backend/src/main/java/com/serviceforge/controller/ReservationController.java:47`). |
| Booking UX does not catch all load failures | Calendar booking errors are surfaced but technician/job list subscriptions have no error handlers; the parts screen handles load errors but some empty states can be ambiguous (`frontend/src/app/technician-calendar/technician-calendar.component.ts:25`; `frontend/src/app/parts-reservation/parts-reservation.component.ts:29`). |
| Client-side validation is weaker than backend rules | Calendar checks required fields but not time ordering or whitespace trimming; parts' explicit reserve guard checks job ID/SKU, relying on HTML constraints and server errors for quantity (`frontend/src/app/technician-calendar/technician-calendar.component.ts:25`; `frontend/src/app/parts-reservation/parts-reservation.component.ts:36`). |
| Frontend API host is fixed | The API base is localhost and no production environment replacement is configured in the inspected build (`frontend/src/environments/environment.ts:3`; `frontend/angular.json:24`). |
| MCP input and output safeguards have limits | Availability schema is timestamp-shaped rather than a full date/time and end-after-start validator; output sanitization applies to string values with fixed phrase patterns, not keys or numeric values (`mcp-server/src/server.ts:40`, `:69`; `mcp-server/src/sanitize.ts:44`, `:50`, `:60`). |
| MCP deployment depends on built output and working directory | The root MCP config starts a relative `mcp-server/dist/index.js`; it does not build that output. Startup requires an existing build and a compatible process working directory (`.mcp.json`; `mcp-server/README.md:57`, `:67`). |
| CORS setting is misleading | `application.properties` declares an allowed-origin property, while the application CORS mapping hardcodes `http://localhost:4200` instead of reading it (`backend/src/main/resources/application.properties:5`; `backend/src/main/java/com/serviceforge/ServiceForgeApplication.java:20`). |
| Frontend tests miss core dashboard flows | Booking, reservation, confirmation, release and their error cases have no frontend specs in the inspected suite; measured coverage was not available. |
| Documentation lags implementation | Feature 3 is labeled spec-only although release exists in the parts UI/service; Feature 5 is labeled candidate-built/in progress although job-board code and tests exist (`pipeline/features/feature-3-release-reservation.md:5`; `pipeline/features/feature-5-dispatcher-job-board.md:5`). |

## Scope and limitations

- Inspected the backend, frontend and MCP source, manifests, tests and runtime configuration. Pipeline feature specs/decisions and the existing modernization target docs were consulted only to clarify historical intent or identify documentation drift.
- Test counts are static source counts. Build, test, dependency-audit and runtime behavior were not executed or independently verified.
- No application code was changed.
