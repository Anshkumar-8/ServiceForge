# 09 Cross-cutting concerns

Status: draft

## Summary

This section covers six concerns that cut across the three containers (backend, Angular frontend, MCP server): error handling, logging, validation, concurrency, configuration and observability. Container, component and context names follow `modernization/analyse/context-map.md` and `modernization/analyse/bounded-contexts/*.md`.

- **Error handling** is not centralised. The backend maps exceptions to an `ApiError` (one `message` field) in three different ways, and the Angular frontend and the MCP server each translate the result for their own reader.
- **Logging and observability** are absent in the backend and the Angular frontend (NFR-20). Only the MCP server writes diagnostics, to stderr.
- **Validation** is split across layers: bean validation on one request, hand-written checks in services and controllers, schema checks in the MCP server, and form checks in two components. One declared validation path has no handler that produces an `ApiError` (BR-5, NEEDS-EVIDENCE).
- **Concurrency**: the Parts reservation context runs under one monitor lock in `PartService`. The Technician scheduling context has no synchronisation, and the lock reads data that booking writes without it (not run, NEEDS-EVIDENCE).
- **Configuration** is mostly hard-coded. One property (`serviceforge.cors.allowed-origin`) exists and is never read.

All state is in memory and is lost on restart (NFR-24). Numbers such as BR-n and NFR-nn refer to `modernization/analyse/business-rules.md` and `modernization/scan/nfr-baseline.md`.

## 1. Error handling

### 1.1 backend

Three mechanisms coexist (`modernization/analyse/context-map.md`, "Shared kernel and leaks"):

1. Per-method `try/catch` that builds `ResponseEntity.status(n).body(new ApiError(msg))` in `JobController` and `DispatchController` (`backend/src/main/java/com/serviceforge/controller/JobController.java:34-39`, `backend/src/main/java/com/serviceforge/controller/DispatchController.java:132-142`).
2. Four controller-local `@ExceptionHandler` methods in `ReservationController` for 400, 404, 409 and 503 (`backend/src/main/java/com/serviceforge/controller/ReservationController.java:47-69`).
3. One extra `@ExceptionHandler` in `DispatchController` for a missing or malformed JSON body (`backend/src/main/java/com/serviceforge/controller/DispatchController.java:146-149`).

The exception-to-status convention is the same everywhere it is applied: `InvalidBookingException` to 400, `IllegalArgumentException` to 404, `IllegalStateException` to 409, and `CriticUnavailableException` to 503, which only the reservation routes produce (`backend/src/main/java/com/serviceforge/service/PartService.java:28-33`, `backend/src/main/java/com/serviceforge/controller/ReservationController.java:66-69`). The body is always `ApiError` with one `message` (`backend/src/main/java/com/serviceforge/dto/ApiError.java:3-14`). `ApiError` has 26 graph edges, the highest fan-in in the graph.

Not found in source code: a `@ControllerAdvice` (searched `ControllerAdvice` in `backend/src`), and a handler for bean-validation failure (searched `MethodArgumentNotValid` in `backend/src`). The exception types `IllegalArgumentException` and `IllegalStateException` are overloaded for "not found" and "conflict", so a bug that throws either from elsewhere would surface as a 404 or 409 (code reading, INFERRED, not run).

### 1.2 Angular frontend

Each of the three feature components keeps an `errorMessage` string and fills it from `err?.error?.message` with a hard-coded fallback (`frontend/src/app/technician-calendar/technician-calendar.component.ts:70-71`, `frontend/src/app/parts-reservation/parts-reservation.component.ts:94-95`, `frontend/src/app/job-board/job-board.component.ts:63-65`). Not found in source code: an `HttpInterceptor`, a global `ErrorHandler`, or a retry (searched `interceptor`, `ErrorHandler`, `retry` in `frontend/src/app`; NFR-17). The module imports `HttpClientModule` only (`frontend/src/app/app.module.ts:3`).

### 1.3 MCP server

The MCP server wraps every tool call in `run`: it checks the budget, runs the call, and turns any failure into a tool result with `isError`. A `ToolError` message is cleaned and capped; any other error becomes "unexpected server error" and only the cleaned text goes to stderr (`mcp-server/src/server.ts:20-33`). `callBackend` maps 400, 404 and 409 to model-readable text and everything else to "unexpected error"; a network or timeout failure says the backend did not respond (`mcp-server/src/client.ts:20-33`, `mcp-server/src/client.ts:60-66`). A 503 from the critic therefore reaches the model as the generic message (BR-28, code reading).

### Error flow

```mermaid
flowchart LR
  AF["Angular frontend"] -->|"HTTP, INFERRED"| BE["backend"]
  MS["MCP server"] -->|"HTTP, INFERRED"| BE
  BE -->|"ApiError message, 400/404/409/503"| AF
  BE -->|"ApiError message, 400/404/409"| MS
  AF -->|"err.error.message or fallback"| UI["errorMessage on screen"]
  MS -->|"ToolError, cleaned, 300 char cap, isError"| MODEL["MCP client model"]
```

| Element | Source | Evidence |
|---|---|---|
| Angular frontend to backend (HTTP, INFERRED) | `modernization/analyse/code-graph-raw.md` (HTTP rows) | `frontend/src/app/services/parts.service.ts:14-32` |
| MCP server to backend (HTTP, INFERRED) | `mcp-server/src/client.ts:35-48` | `modernization/analyse/context-map.md` (relationships table) |
| backend ApiError 400/404/409/503 | `backend/src/main/java/com/serviceforge/controller/ReservationController.java:47-69` | `backend/src/main/java/com/serviceforge/dto/ApiError.java:3-14` |
| backend ApiError 400/404/409 (direct) | `backend/src/main/java/com/serviceforge/controller/JobController.java:34-39` | same file, lines 34-39 |
| errorMessage on screen | `frontend/src/app/parts-reservation/parts-reservation.component.ts:94-95` | `frontend/src/app/technician-calendar/technician-calendar.component.ts:70-71` |
| ToolError, cleaned, cap 300 | `mcp-server/src/server.ts:26-32` | `mcp-server/src/sanitize.ts:59-63` |
| MCP client model | `mcp-server/src/server.ts:9-14` | `mcp-server/src/index.ts:17` |

## 2. Logging

| Container | As implemented | Evidence |
|---|---|---|
| backend | Not found in source code: no logger, no `System.out`, no actuator or metrics dependency (searched `Logger`, `Slf4j`, `System.out`, `log.` in `backend/src/main`; dependency list checked at `backend/pom.xml:24-38`). `application.properties` has no logging key (searched `logging`, `debug`). | `modernization/scan/nfr-baseline.md` NFR-20, `backend/src/main/resources/application.properties:1-5` |
| Angular frontend | Not found in source code (searched `console.` in non-test files under `frontend/src/app` returned no production logging; see NFR-20, which searched the same tree for logger use). NEEDS-EVIDENCE for a precise `console` search, which was not re-run here. | `modernization/scan/nfr-baseline.md` NFR-20 |
| MCP server | stderr only, because stdout is the MCP channel. Diagnostics: startup line, scope error before exit code 1, budget warning at 80 percent, cleaned error text. The raw error object is deliberately not logged. | `mcp-server/src/index.ts:6-18`, `mcp-server/src/budget.ts:27`, `mcp-server/src/server.ts:30-31` |

No audit trail exists for the six write routes (BR-n list in `modernization/analyse/context-map.md`, lead 1). Reservations store `user`, `createdAt` and `decisionReason` as data, not as a log (`backend/src/main/java/com/serviceforge/model/PartReservation.java:19-25`).

## 3. Validation

Validation is done at five places with different styles.

| Layer | What is checked | Failure result | Evidence |
|---|---|---|---|
| backend DTO (bean validation) | `BookJobRequest`: `technicianId` and times not null, `customerName` not blank (BR-5) | `@Valid` is present, no handler turns the failure into an `ApiError`: body not known, NEEDS-EVIDENCE | `backend/src/main/java/com/serviceforge/dto/BookJobRequest.java:10-20`, `backend/src/main/java/com/serviceforge/controller/JobController.java:26` |
| backend controller (hand written) | job board `date` regex and parse, `status` enum, availability `start` and `end` ISO parse, low-stock `threshold` digits, reservation id numeric | 400 with `ApiError` | `backend/src/main/java/com/serviceforge/controller/DispatchController.java:48-66`, `backend/src/main/java/com/serviceforge/controller/DispatchController.java:76`, `backend/src/main/java/com/serviceforge/controller/DispatchController.java:104-113`, `backend/src/main/java/com/serviceforge/controller/DispatchController.java:164-169` |
| backend service (hand written) | booking window end after start (BR-1); reserve quantity at least 1 (NFR-09); job-route shape, lengths 100 and 500, no duplicate part (BR-14) | `InvalidBookingException`, 400 | `backend/src/main/java/com/serviceforge/service/TechnicianAvailabilityService.java:59-62`, `backend/src/main/java/com/serviceforge/service/PartService.java:103-108`, `backend/src/main/java/com/serviceforge/service/PartService.java:277-312` |
| MCP server (schema) | ISO local date-time pattern, positive integer ids, quantity at least 1, `confirmed` exactly true, scope value, `MAX_CALLS` at least 1 | MCP SDK schema rejection (not run), `isError` result, or process exit 1 (BR-24, BR-25, BR-26, BR-29) | `mcp-server/src/server.ts:36-38`, `mcp-server/src/server.ts:128-134`, `mcp-server/src/confirm.ts:13-14`, `mcp-server/src/scope.ts:10-15`, `mcp-server/src/budget.ts:8-18` |
| Angular frontend (form and response) | booking form needs name, start, end; reserve form needs job id and part; job board response shape and status are checked before render (BR-30, BR-31) | on-screen message | `frontend/src/app/technician-calendar/technician-calendar.component.ts:50-53`, `frontend/src/app/parts-reservation/parts-reservation.component.ts:37-40`, `frontend/src/app/job-board/job-board.component.ts:6-26` |

Observations carried from `modernization/analyse/business-rules.md` (code reading, not run):

- The sku-route reserve reads `jobId` and `quantity` through `Number.intValue()` and `longValue()`, so a fractional or very large number is truncated or wrapped before the "at least 1" check (`backend/src/main/java/com/serviceforge/controller/DispatchController.java:133-134`).
- The unknown-sku error message lists every known sku (`backend/src/main/java/com/serviceforge/service/PartService.java:321-323`).
- Reservation `notes` are checked for length only and are never a rule input (BR-23, `backend/src/main/java/com/serviceforge/service/PartService.java:293-296`).

## 4. Concurrency

### 4.1 Parts reservation (locked)

`PartService` owns the reservation list, the id counter and the `remembered` request map, all guarded by one `Object lock`. All nine ledger methods synchronise on it, so check-then-write on stock is atomic within a single process (`backend/src/main/java/com/serviceforge/service/PartService.java:39-43`, `backend/src/main/java/com/serviceforge/service/PartService.java:109`, `backend/src/main/java/com/serviceforge/service/PartService.java:170`). Job-route reserve is idempotent by `requestId` and all-or-nothing (BR-15, BR-16, NFR-28). The lock is a plain in-process monitor, so the backend is single-instance by construction (NFR-25).

### 4.2 Technician scheduling (unlocked)

`bookJob` runs a check-then-save over a plain `ArrayList` with no synchronisation: it filters the technician's jobs, throws on overlap, then appends the new job (`backend/src/main/java/com/serviceforge/service/TechnicianAvailabilityService.java:58-85`, `backend/src/main/java/com/serviceforge/data/MockDataStore.java:25-27`, `backend/src/main/java/com/serviceforge/data/MockDataStore.java:90-93`). Not found in source code: `synchronized` or a concurrent collection in those two files (NFR-26). `MockDataStore` uses an `AtomicLong` for job ids only (`backend/src/main/java/com/serviceforge/data/MockDataStore.java:28`). Two parallel bookings for the same technician could both pass the check; the behaviour under concurrency was not run (NEEDS-EVIDENCE).

### 4.3 Cross-boundary gap

The reservation lock reads `jobs` while `bookJob` appends to `jobs` without that lock (`backend/src/main/java/com/serviceforge/service/PartService.java:330-331`, `backend/src/main/java/com/serviceforge/data/MockDataStore.java:90-93`). The lock therefore does not protect that read (confirmed by reading, `modernization/analyse/context-map.md`, lead 3).

### 4.4 Frontend and MCP server

The job board component cancels an in-flight request before starting a new one (`frontend/src/app/job-board/job-board.component.ts:48`, NFR-32). The MCP server keeps a process-local `CallBudget` (used count, per-key failure counts) and a session limit of 100 calls (`mcp-server/src/budget.ts:20-27`, NFR-03). It has no shared state with the backend.

Not found in source code: `@Async`, `@Scheduled`, `@Transactional`, or any queue or thread-pool configuration (searched in `backend/src/main`; NFR search list in `modernization/scan/nfr-baseline.md`).

### Concurrency map

```mermaid
flowchart TB
  subgraph TS["Technician scheduling context"]
    TAS["TechnicianAvailabilityService"]
  end
  subgraph PR["Parts reservation context"]
    PS["PartService"]
    LK["lock monitor"]
  end
  MDS["MockDataStore"]
  TAS -->|"DI, EXTRACTED, unlocked add"| MDS
  PS -->|"DI, EXTRACTED"| MDS
  PS -->|"synchronized on"| LK
  PS -->|"reads jobs inside lock, INFERRED"| MDS
```

| Element | Source | Evidence |
|---|---|---|
| TechnicianAvailabilityService | `backend/src/main/java/com/serviceforge/service/TechnicianAvailabilityService.java:34` | `modernization/analyse/context-map.md` (contexts table) |
| PartService | `backend/src/main/java/com/serviceforge/service/PartService.java:36-43` | same file, lines 36-43 |
| lock monitor | `backend/src/main/java/com/serviceforge/service/PartService.java:41` | `backend/src/main/java/com/serviceforge/service/PartService.java:109` |
| MockDataStore | `backend/src/main/java/com/serviceforge/data/MockDataStore.java:19-27` | `modernization/analyse/context-map.md` (shared kernel) |
| TechnicianAvailabilityService to MockDataStore, DI | `backend/src/main/java/com/serviceforge/service/TechnicianAvailabilityService.java:34` | graph DI edge `service -> data` (25 edges) |
| unlocked add | `backend/src/main/java/com/serviceforge/data/MockDataStore.java:90-93` | `backend/src/main/java/com/serviceforge/service/TechnicianAvailabilityService.java:83-85` |
| PartService to MockDataStore, DI | `backend/src/main/java/com/serviceforge/service/PartService.java:49-57` | graph DI edge `service -> data` |
| synchronized on lock | `backend/src/main/java/com/serviceforge/service/PartService.java:109` | `backend/src/main/java/com/serviceforge/service/PartService.java:170` |
| reads jobs inside lock | `backend/src/main/java/com/serviceforge/service/PartService.java:330-331` | `backend/src/main/java/com/serviceforge/service/PartService.java:111-116` |

## 5. Configuration

| Item | Value and where it is set | Read by code? | Evidence |
|---|---|---|---|
| backend port | `server.port=8080` | yes, by Spring | `backend/src/main/resources/application.properties:2` |
| backend name | `spring.application.name=serviceforge-backend` | yes, by Spring | `backend/src/main/resources/application.properties:1` |
| CORS origin property | `serviceforge.cors.allowed-origin=http://localhost:4200` | no. The origin is a string literal; the property is never read (searched `@Value`, `Environment`, `ConfigurationProperties`, `allowed-origin` in `backend/src/main`) | `backend/src/main/resources/application.properties:4-5`, `backend/src/main/java/com/serviceforge/ServiceForgeApplication.java:21-23` |
| CORS methods | GET, POST, PUT, DELETE, OPTIONS for `/api/**`; no `PUT` route exists (searched `PutMapping`). NFR-31 says four methods, the code lists five | yes, hard-coded | `backend/src/main/java/com/serviceforge/ServiceForgeApplication.java:21-23` |
| Travel buffer | 45 minutes, constant | yes | `backend/src/main/java/com/serviceforge/service/TechnicianAvailabilityService.java:30` |
| Seed data | 3 technicians, 3 jobs, 5 parts, loaded by `@PostConstruct` | yes | `backend/src/main/java/com/serviceforge/data/MockDataStore.java:30-53` |
| Frontend API base URL | `http://localhost:8080/api`, one `environment` file; `production: false` | yes, by the three HTTP services | `frontend/src/environments/environment.ts:1-4`, `frontend/src/app/services/job-board.service.ts:9` |
| MCP backend URL | env `SERVICEFORGE_BASE_URL`, default `http://localhost:8080` | yes | `mcp-server/src/client.ts:4` |
| MCP scope | env `SERVICEFORGE_SCOPE`, `read` unless `dispatch`, other value exits | yes | `mcp-server/src/scope.ts:10-15`, `mcp-server/src/index.ts:11-15` |
| MCP call budget | env `MAX_CALLS`, default 100, whole number at least 1 | yes | `mcp-server/src/budget.ts:8-18`, `mcp-server/src/index.ts:12` |
| MCP timeout, retry cap, error cap | 5000 ms, 3, 300 characters; constants | yes | `mcp-server/src/client.ts:5`, `mcp-server/src/budget.ts:9`, `mcp-server/src/sanitize.ts:11` |

Not found in source code: Spring profiles, a production environment file, secret or credential configuration (searched `profile`, `application-` under `backend/src/main/resources`; `environment.prod` under `frontend/src/environments` was not found in the inventory, NEEDS-EVIDENCE for a file search not re-run here). Secret findings from the scan are carried in `modernization/scan/cve-sast-secrets-report.md` and section 06.

## 6. Observability

Not found in source code. Searches attempted (from `modernization/scan/nfr-baseline.md`, NFR-12 to NFR-14, NFR-20): "Logger", "Slf4j", "System.out", "log." in `backend/src/main`; "latency", "response time", "SLA", "uptime", "health" in `backend/`, `frontend/src/app` and `mcp-server/src`; no actuator, metrics or tracing dependency at `backend/pom.xml:24-38`. There is no health endpoint among the 15 HTTP routes (`modernization/analyse/code-graph.md`, route table). The only signals the system emits are the MCP stderr lines in section 2 and the 80 percent budget warning (NFR-05). No latency, throughput, availability or recovery target exists (NFR-12 to NFR-15, all NEEDS-EVIDENCE in the NFR baseline).

## Traceability

Each diagram carries its own traceability table above (error flow: 7 rows; concurrency map: 9 rows). Claim-level evidence for the prose sits inline as `path:Lstart-Lend`. Summary of sources by concern:

| Concern | Primary sources | Evidence |
|---|---|---|
| Error handling | `ReservationController`, `JobController`, `DispatchController`, `ApiError`, three feature components, `mcp-server/src/client.ts`, `mcp-server/src/server.ts` | `modernization/analyse/context-map.md`, `modernization/analyse/business-rules.md` |
| Logging, observability | `mcp-server/src/index.ts`, `mcp-server/src/budget.ts`, `backend/pom.xml` | `modernization/scan/nfr-baseline.md` NFR-20 |
| Validation | `BookJobRequest`, `DispatchController`, `PartService`, `TechnicianAvailabilityService`, `mcp-server/src/server.ts` | `modernization/analyse/business-rules.md` BR-1 to BR-31 |
| Concurrency | `PartService`, `TechnicianAvailabilityService`, `MockDataStore` | `modernization/scan/nfr-baseline.md` NFR-25, NFR-26 |
| Configuration | `application.properties`, `ServiceForgeApplication`, `environment.ts`, `client.ts`, `scope.ts`, `budget.ts` | `modernization/scan/nfr-baseline.md` NFR-01 to NFR-11, NFR-31 |

## Open questions

1. What body does Spring return when `@Valid` fails on `POST /api/jobs` (BR-5)? No handler produces an `ApiError`, and the frontend reads `err.error.message`. NEEDS-EVIDENCE (framework behaviour, not run).
2. What happens when two bookings for one technician arrive concurrently, and when a booking races a reservation that reads `jobs`? Read as a gap, not run. NEEDS-EVIDENCE.
3. Does the Angular frontend contain any `console` logging? NFR-20 searched for logger use, but a dedicated `console.` search of non-test files was not re-run here. NEEDS-EVIDENCE.
4. Is there an `environment.prod` file or any build-time configuration swap in the Angular frontend? Only `environment.ts` was cited. NEEDS-EVIDENCE.
5. CORS methods: NFR-31 says four, the code lists five (`backend/src/main/java/com/serviceforge/ServiceForgeApplication.java:23`). The NFR baseline should be corrected in a later revision of that document; this section follows the code.
