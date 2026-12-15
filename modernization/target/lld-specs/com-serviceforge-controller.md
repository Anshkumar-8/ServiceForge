# LLD: `com.serviceforge.controller`

Mode: Rewrite with compliance review (compliance 5; framework gap 2). Container: `Backend API`. Tasks: T-02 (HUMAN), T-09, T-10, T-18, T-19, T-20, T-34, T-37. Features: F-1 to F-10. Four controllers kept, route table unchanged (G-5; `target-architecture.md` section 3).

## Responsibilities

- Serve the 15 routes with identical status codes and `ApiError` bodies (NFR-29), and map service exceptions to 400, 404, 409, 503.
- Reproduce the four framework-produced answers (AC-1.3, AC-2.2, AC-3.3, AC-10.2) exactly as captured from the legacy by T-09 (ADR-015). Until captured they are NEEDS-EVIDENCE and this spec does not assert a body or code for them.
- Add no route, no actuator and no authentication filter (ADR-008, ADR-017). Conditional on T-02: if a person chooses to add authentication, this spec is superseded (new scope, AC-12.8 and AC-10.1 change).

## API surface

| Controller | Route | Handler signature | Success | Errors |
|---|---|---|---|---|
| `TechnicianController` (`@RequestMapping("/api/technicians")`) | `GET /api/technicians` | `ResponseEntity<List<Technician>> getAllTechnicians()` | 200 | none |
| | `GET /api/technicians/{id}` | `ResponseEntity<?> getTechnician(@PathVariable Long id)` | 200 | 404 "No technician with id {id}"; non-numeric id framework-produced (AC-1.3) |
| | `GET /api/technicians/{id}/jobs` | `getJobsForTechnician(@PathVariable Long id)` | 200 | 404 as above (`TechnicianController.java:25-44`) |
| `JobController` (`/api/jobs`) | `POST /api/jobs` | `ResponseEntity<?> bookJob(@Valid @RequestBody BookJobRequest)` | 201 job | 400 end not after start; 404 unknown technician; 409 conflict; bean-validation 400 framework-produced (AC-2.2) (`JobController.java:25-39`) |
| `DispatchController` | `GET /api/jobs?date&status` | `getJobs(String date, String status)` | 200 rows | 400 "date must use YYYY-MM-DD" (regex `[0-9]{4}-[0-9]{2}-[0-9]{2}` then `LocalDate.parse`); 400 "status must be SCHEDULED, COMPLETED, or CANCELLED" |
| | `GET /api/technicians/{id}/availability?start&end` | `getAvailability(Long id, String start, String end)` | 200 `{technicianId, start, end, available, travelBufferMinutes}` with `start` and `end` echoed as sent | 400 "start and end must be ISO date-times like 2026-12-02T14:00:00"; 400 end-not-after-start message; 404; missing parameter framework-produced (AC-3.3) |
| | `GET /api/parts` | `getParts()` | 200 | none |
| | `GET /api/parts/low-stock?threshold` | `getLowStockParts(String threshold)` | 200, `[]` when none | 400 "threshold is required and must be a whole number from 0 to 2147483647" for missing, empty, signed, decimal, repeated, overflow; raw value never echoed (regex `[0-9]+` then `Integer.parseInt`) |
| | `GET /api/parts/{sku}` | `getPart(String sku)` | 200 | 404 "unknown sku '{sku}'; known skus are ..." |
| | `POST /api/parts/{sku}/reservations` | `reservePart(String sku, Map<String,Object> body)` | 201 | `jobId` and `quantity` read as `Number` only (non-numeric counts as missing; `longValue()` and `intValue()` truncate or wrap); 400/404/409 via the service; `@ExceptionHandler(HttpMessageNotReadableException)` gives 400 "request body is missing or is not valid JSON" |
| | `GET /api/reservations?sku&jobId` | `listReservations(String sku, Long jobId)` | 200 | 404 unknown sku; non-numeric `jobId` framework-produced (AC-10.2) |
| | `DELETE /api/reservations/{id}` | `releaseReservation(String id)` | 200 reservation | 400 "reservation id must be a number, got '{id}'" (echoes the path text, SEC-6, pinned by AC-9.2); 404 |
| `ReservationController` | `POST /api/jobs/{jobId}/reservations` | `reserve(Long jobId, ReserveRequest)` | 201 `ReservationResult` | `badRequest` for `InvalidBookingException`, `HttpMessageNotReadableException` and path-type mismatch gives 400 ("request body is missing or is not valid JSON", "path id must be a number"); `notFound` 404; `conflict` 409; |
| | `POST /api/reservations/{id}/confirm` | `confirm(Long id)` | 200 with `CONFIRMED` or `REJECTED` | 400, 404, 409, `criticUnavailable` 503 (`ReservationController.java:36-69`) |
| | `POST /api/reservations/{id}/release` | `release(Long id)` | 200 | 400 "path id must be a number", 404; repeat is safe (AC-9.4, AC-9.8) |

Every handler returns `ResponseEntity<T>`, constructor injection only (`AGENTS.md`, Coding conventions). Each of the three handler-bearing controllers keeps its own local handlers; consolidating them is allowed only if the harness stays green (`target-architecture.md` section 5, Error handling).

## Data ownership

None. Controllers hold no state. Bodies that carry PII (PII-01 to PII-04) are passed through unfiltered, as in the legacy: responses are whole model objects (`compliance-map.md`, Notes); ADR-010 replicates `user` and `notes` on `GET /api/reservations`. Nothing is logged from a body (ADR-017).

## Internals

- Dead member X6: the `DispatchController.dataStore` field is injected and never read (`DispatchController.java:31`). It is removed only if T-11's search shows that no baseline test constructs `DispatchController` with it; otherwise the constructor parameter list stays and the field is dropped (A-10). The baseline tests use `standaloneSetup`, so constructor shape matters.
- Parsing details that are behaviour: `reservePart` reads JSON as `Map<String,Object>` so a string `jobId` is "missing" (AC-6.3); the low-stock and delete routes take `String` so every bad form answers an `ApiError` (`DispatchController.java:99-113`, `161-169`). Do not "improve" them to typed parameters.
- Jackson settings: the Spring Boot 3.x default `ObjectMapper` serialises `LocalDateTime` as the legacy does (ISO strings); the harness diffs a booking response to prove it (`r28`, #9). Any difference is reported to a person (C-2), never fixed silently.
- CORS mapping lives in `com.serviceforge`. Concurrency: none here.
- Logging: no controller logs a request or a response body; unexpected exceptions are logged by the framework handler with level and class only (ADR-017). Test `pii-log-exclusion` (T-34) books a job, forces a 409 and holds a reservation and asserts that no log line contains the customer name, technician name, `user` or `notes`.

## Integration

- Calls `TechnicianAvailabilityService`, `JobBoardService`, `PartService`. Called by `frontend-src-app-services.md` (`ApiClient`) and `mcp-server-src.md` (`callBackend`).
- Parity: `parity/run.mjs` replays all 15 routes and the gap scenarios (T-10, T-20); `r29_everyErrorStatusCarriesAnApiErrorBody` (#28) must pass unchanged.
- The trusted-network statement for ADR-008 (replicate branch) is documented by T-37.
