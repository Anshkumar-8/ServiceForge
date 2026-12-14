# Domain model (as-is, tag legacy-frozen-v1)

Evidence tier: tier-1 (tree-sitter AST, see `modernization/analyse/code-graph-raw.md`). Every field below was read from the cited declaration. "State" means in-memory data only: there is no database (`backend/src/main/java/com/serviceforge/data/MockDataStore.java:18-21`), so every entity is created at start-up or by a request and is lost on restart.

## Entities

Seven entities: four model classes and three pieces of in-memory store or session state.

### E1 Technician

Declaration `backend/src/main/java/com/serviceforge/model/Technician.java:3-34`. Seeded, never created by a request.

| Field | Type | Nullable | Default or initial value | Declaration |
|---|---|---|---|---|
| `id` | `Long`, final | no null check in code (set by constructor) | seed 1, 2, 3 | `backend/src/main/java/com/serviceforge/model/Technician.java:5`, `backend/src/main/java/com/serviceforge/data/MockDataStore.java:32-34` |
| `name` | `String`, mutable | no null check | seed "Jordan Reyes", "Priya Nair", "Sam Okafor" | `backend/src/main/java/com/serviceforge/model/Technician.java:6`, `backend/src/main/java/com/serviceforge/data/MockDataStore.java:32-34` |
| `region` | `String`, mutable | no null check | seed "North", "South", "East" | `backend/src/main/java/com/serviceforge/model/Technician.java:7`, `backend/src/main/java/com/serviceforge/data/MockDataStore.java:32-34` |

Constructor `backend/src/main/java/com/serviceforge/model/Technician.java:9-13`. No rule reads `region` (see `business-rules.md`, rules read from names).

### E2 Job

Declaration `backend/src/main/java/com/serviceforge/model/Job.java:5-51`.

| Field | Type | Nullable | Default or initial value | Declaration |
|---|---|---|---|---|
| `id` | `Long`, final | assigned by `MockDataStore.nextJobId()` | sequence starting at 1 | `backend/src/main/java/com/serviceforge/model/Job.java:7`, `backend/src/main/java/com/serviceforge/data/MockDataStore.java:28`, `backend/src/main/java/com/serviceforge/data/MockDataStore.java:95-97` |
| `technicianId` | `Long`, final | request-validated non-null for new jobs | seed 1, 1, 2 | `backend/src/main/java/com/serviceforge/model/Job.java:8`, `backend/src/main/java/com/serviceforge/data/MockDataStore.java:37-47` |
| `customerName` | `String`, final | request-validated non-blank for new jobs | seed "Acme Corp", "Northwind Traders", "Globex" | `backend/src/main/java/com/serviceforge/model/Job.java:9`, `backend/src/main/java/com/serviceforge/dto/BookJobRequest.java:13-14` |
| `startTime` | `LocalDateTime`, final | request-validated non-null | seed: today at 09:00, 14:00, 10:00 | `backend/src/main/java/com/serviceforge/model/Job.java:10`, `backend/src/main/java/com/serviceforge/data/MockDataStore.java:37-47` |
| `endTime` | `LocalDateTime`, final | request-validated non-null | seed: today at 11:00, 15:30, 12:00 | `backend/src/main/java/com/serviceforge/model/Job.java:11`, `backend/src/main/java/com/serviceforge/data/MockDataStore.java:37-47` |
| `status` | `JobStatus`, mutable | none | `SCHEDULED` for every job created (seed and `bookJob`) | `backend/src/main/java/com/serviceforge/model/Job.java:12`, `backend/src/main/java/com/serviceforge/service/TechnicianAvailabilityService.java:83` |

Constructor `backend/src/main/java/com/serviceforge/model/Job.java:14-22`. The only mutator is `setStatus` (`backend/src/main/java/com/serviceforge/model/Job.java:48-50`); no production code calls it (Not found in source code: searched `.setStatus(` in `backend/src/main`; the three hits at `backend/src/main/java/com/serviceforge/service/PartService.java:244-258` change a reservation, not a job). A job therefore never leaves `SCHEDULED` in production; `COMPLETED` and `CANCELLED` exist only as enum values and as test fixtures.

### E3 Part

Declaration `backend/src/main/java/com/serviceforge/model/Part.java:3-38`.

| Field | Type | Nullable | Default or initial value | Declaration |
|---|---|---|---|---|
| `id` | `Long`, final | yes: the three-argument constructor passes `null` | seed 1 to 5 | `backend/src/main/java/com/serviceforge/model/Part.java:5`, `backend/src/main/java/com/serviceforge/model/Part.java:18-20`, `backend/src/main/java/com/serviceforge/data/MockDataStore.java:49-53` |
| `sku` | `String`, final | no null check | seed CAP-40UF, CTR-24V, THM-STD, CMP-CLUTCH, FLT-16 | `backend/src/main/java/com/serviceforge/model/Part.java:6`, `backend/src/main/java/com/serviceforge/data/MockDataStore.java:49-53` |
| `name` | `String`, final | no null check | seed "Capacitor 40uF", "Contactor 24V", "Thermostat", "Compressor Clutch", "Filter 16in" | `backend/src/main/java/com/serviceforge/model/Part.java:7`, `backend/src/main/java/com/serviceforge/data/MockDataStore.java:49-53` |
| `quantityOnHand` | `int`, final | primitive | seed 10, 3, 0, 1, 5 | `backend/src/main/java/com/serviceforge/model/Part.java:8`, `backend/src/main/java/com/serviceforge/data/MockDataStore.java:49-53` |

`quantityOnHand` is final and has no setter, so stock is never decremented by a reservation; availability is derived (`backend/src/main/java/com/serviceforge/model/Part.java:34-37`, `backend/src/main/java/com/serviceforge/service/PartService.java:326-335`).

### E4 PartReservation

Declaration `backend/src/main/java/com/serviceforge/model/PartReservation.java:11-96`. One row is one part for one job; a multi-part request is stored as one row per part sharing a `requestId` (`backend/src/main/java/com/serviceforge/model/PartReservation.java:7-9`). Serialised with `@JsonInclude(NON_NULL)` (`backend/src/main/java/com/serviceforge/model/PartReservation.java:11`).

| Field | Type | Nullable | Default or initial value | Declaration |
|---|---|---|---|---|
| `id` | `Long`, final | no | `nextReservationId++` starting at 1 | `backend/src/main/java/com/serviceforge/model/PartReservation.java:14`, `backend/src/main/java/com/serviceforge/service/PartService.java:40`, `backend/src/main/java/com/serviceforge/service/PartService.java:125` |
| `sku` | `String`, final | no | copied from the part | `backend/src/main/java/com/serviceforge/model/PartReservation.java:15`, `backend/src/main/java/com/serviceforge/service/PartService.java:211` |
| `jobId` | `Long`, final | no | request value | `backend/src/main/java/com/serviceforge/model/PartReservation.java:16` |
| `quantity` | `int`, final | primitive | request value, at least 1 | `backend/src/main/java/com/serviceforge/model/PartReservation.java:17` |
| `partId` | `Long`, final | yes (four-argument constructor passes `null`) | part id | `backend/src/main/java/com/serviceforge/model/PartReservation.java:18`, `backend/src/main/java/com/serviceforge/model/PartReservation.java:27-29` |
| `user` | `String`, final | yes | sku route: literal "api"; job route: request `user` trimmed | `backend/src/main/java/com/serviceforge/model/PartReservation.java:19`, `backend/src/main/java/com/serviceforge/service/PartService.java:126`, `backend/src/main/java/com/serviceforge/service/PartService.java:212` |
| `notes` | `String`, final | yes | sku route: `null`; job route: request `notes` (max 500) | `backend/src/main/java/com/serviceforge/model/PartReservation.java:20-21`, `backend/src/main/java/com/serviceforge/service/PartService.java:126`, `backend/src/main/java/com/serviceforge/service/PartService.java:212` |
| `requestId` | `String`, final | yes | sku route: random UUID; job route: request `requestId` | `backend/src/main/java/com/serviceforge/model/PartReservation.java:22`, `backend/src/main/java/com/serviceforge/service/PartService.java:126`, `backend/src/main/java/com/serviceforge/service/PartService.java:213` |
| `createdAt` | `String`, final | no | `Instant.now().toString()` at construction | `backend/src/main/java/com/serviceforge/model/PartReservation.java:23`, `backend/src/main/java/com/serviceforge/model/PartReservation.java:41` |
| `status` | `ReservationStatus`, `volatile`, mutable | no | `HELD` | `backend/src/main/java/com/serviceforge/model/PartReservation.java:24`, `backend/src/main/java/com/serviceforge/model/PartReservation.java:80-86` |
| `decisionReason` | `String`, `volatile`, mutable | yes | `null`; set when the critic rejects a confirm | `backend/src/main/java/com/serviceforge/model/PartReservation.java:25`, `backend/src/main/java/com/serviceforge/model/PartReservation.java:88-95`, `backend/src/main/java/com/serviceforge/service/PartService.java:247` |

### E5 MockDataStore state (seed data and job sequence)

Declaration `backend/src/main/java/com/serviceforge/data/MockDataStore.java:22-98`. A Spring `@Component`; `seed()` runs as `@PostConstruct` (`backend/src/main/java/com/serviceforge/data/MockDataStore.java:30-31`).

| Field | Type | Nullable | Initial value | Declaration |
|---|---|---|---|---|
| `technicians` | `List<Technician>` (`ArrayList`, final) | no | empty, then 3 seeded | `backend/src/main/java/com/serviceforge/data/MockDataStore.java:25`, `backend/src/main/java/com/serviceforge/data/MockDataStore.java:32-34` |
| `jobs` | `List<Job>` (`ArrayList`, final) | no | empty, then 3 seeded, plus every booked job | `backend/src/main/java/com/serviceforge/data/MockDataStore.java:26`, `backend/src/main/java/com/serviceforge/data/MockDataStore.java:37-47`, `backend/src/main/java/com/serviceforge/data/MockDataStore.java:90-93` |
| `parts` | `List<Part>` (`ArrayList`, final) | no | empty, then 5 seeded | `backend/src/main/java/com/serviceforge/data/MockDataStore.java:27`, `backend/src/main/java/com/serviceforge/data/MockDataStore.java:49-53` |
| `jobIdSequence` | `AtomicLong`, final | no | 1 | `backend/src/main/java/com/serviceforge/data/MockDataStore.java:28` |

None of these collections is synchronised; only the sequence is atomic (`backend/src/main/java/com/serviceforge/data/MockDataStore.java:25-28`). The store hands out an unmodifiable live view of `technicians`, `jobs` and `parts` (`backend/src/main/java/com/serviceforge/data/MockDataStore.java:56-58`, `backend/src/main/java/com/serviceforge/data/MockDataStore.java:70-72`, `backend/src/main/java/com/serviceforge/data/MockDataStore.java:78-80`).

### E6 Reservation ledger state (inside PartService)

Declaration `backend/src/main/java/com/serviceforge/service/PartService.java:37-43`.

| Field | Type | Nullable | Initial value | Declaration |
|---|---|---|---|---|
| `dataStore` | `MockDataStore`, final | no | injected | `backend/src/main/java/com/serviceforge/service/PartService.java:37` |
| `critic` | `ReservationCritic`, final | no | injected; the single-argument constructor builds a `DefaultReservationCritic` | `backend/src/main/java/com/serviceforge/service/PartService.java:38`, `backend/src/main/java/com/serviceforge/service/PartService.java:49-57` |
| `reservations` | `List<PartReservation>` (`ArrayList`, final) | no | empty | `backend/src/main/java/com/serviceforge/service/PartService.java:39` |
| `nextReservationId` | `long` | primitive | 1 | `backend/src/main/java/com/serviceforge/service/PartService.java:40` |
| `lock` | `Object`, final | no | `new Object()` | `backend/src/main/java/com/serviceforge/service/PartService.java:41` |
| `remembered` | `Map<String, RememberedRequest>` (`HashMap`, final), "Guarded by lock" | no | empty; entries are never removed | `backend/src/main/java/com/serviceforge/service/PartService.java:42-43`, `backend/src/main/java/com/serviceforge/service/PartService.java:219` |
| `MAX_ID_TEXT_LENGTH` | `static final int` | primitive | 100 | `backend/src/main/java/com/serviceforge/service/PartService.java:275` |

Reservation ids are a separate sequence from job ids and from part ids (`backend/src/main/java/com/serviceforge/service/PartService.java:40`, `backend/src/main/java/com/serviceforge/data/MockDataStore.java:28`).

### E7 MCP session state (CallBudget)

Declaration `mcp-server/src/budget.ts:20-63`. The state lives in the MCP process, not in the backend.

| Field | Type | Nullable | Initial value | Declaration |
|---|---|---|---|---|
| `used` | `number`, private | no | 0 | `mcp-server/src/budget.ts:21` |
| `warned` | `boolean`, private | no | `false` | `mcp-server/src/budget.ts:22` |
| `failures` | `Map<string, number>`, private | no | empty | `mcp-server/src/budget.ts:23` |
| `maxCalls` | `number`, readonly constructor property | no | `DEFAULT_MAX_CALLS` = 100 unless `MAX_CALLS` env is set | `mcp-server/src/budget.ts:8`, `mcp-server/src/budget.ts:26`, `mcp-server/src/index.ts:11` |
| `warn` | `(msg: string) => void`, private readonly | no | writes to stderr | `mcp-server/src/budget.ts:27` |

## Aggregates

Boundaries are consistency boundaries, not folders. Three are declared; only one is actually protected.

### A1 Reservation ledger (protected)

- Root and members: `PartService` state E6 (`reservations`, `nextReservationId`, `remembered`) and the `PartReservation` rows in it. `Part` is referenced by sku or id, not owned; `Job` is read, not owned.
- Lock: one monitor `lock` (`backend/src/main/java/com/serviceforge/service/PartService.java:41`), taken by every method that touches the ledger: `listParts` (`:61`), `listLowStock` (`:75`), `getPart` (`:87`), `reserve` (`:109`), `release` (`:134`), `listReservations` (`:148`), `reserveForJob` (`:170`), `confirm` (`:229`), `releaseHold` (`:255`), all in `backend/src/main/java/com/serviceforge/service/PartService.java`. The class comment states that check, reserve and idempotency bookkeeping all run under the one lock (`backend/src/main/java/com/serviceforge/service/PartService.java:26-33`).
- Invariants protected: (1) `available = quantityOnHand - sum(active reservation quantities whose job is not CANCELLED)` is never driven below zero by a reserve, because the check `quantity > available` and the `reservations.add` happen inside one synchronized block (`backend/src/main/java/com/serviceforge/service/PartService.java:109-128`, `backend/src/main/java/com/serviceforge/service/PartService.java:196-215`); (2) at most one active reservation per job and part on the HTTP routes (`backend/src/main/java/com/serviceforge/service/PartService.java:117-119`, `backend/src/main/java/com/serviceforge/service/PartService.java:190-195`); (3) a `requestId` maps to one fingerprint (`backend/src/main/java/com/serviceforge/service/PartService.java:171-178`); (4) a multi-part request writes all rows or none (`backend/src/main/java/com/serviceforge/service/PartService.java:209-215`); (5) reservation status changes only through `confirm` and `releaseHold`, under the lock (`backend/src/main/java/com/serviceforge/service/PartService.java:243-248`, `backend/src/main/java/com/serviceforge/service/PartService.java:257-259`).
- Publish: `status` and `decisionReason` are `volatile` so unlocked readers (the serialiser) see updates (`backend/src/main/java/com/serviceforge/model/PartReservation.java:24-25`). `listReservations` returns the live row objects, not copies (`backend/src/main/java/com/serviceforge/service/PartService.java:152-156`).
- Gap: `release` (DELETE) removes the row from `reservations` but not the entry in `remembered` (`backend/src/main/java/com/serviceforge/service/PartService.java:133-143`, `backend/src/main/java/com/serviceforge/service/PartService.java:219`), so a replay of the same `requestId` returns the old result whose rows no longer exist in the ledger (code reading, not run).
- The lock does not cover `Job`: `availableOf` reads jobs through `dataStore.findJob` (`backend/src/main/java/com/serviceforge/service/PartService.java:330-331`) while `bookJob` writes `jobs` without it (see A2).

### A2 Technician schedule (declared, not protected)

- Members: a technician's `Job` rows in `MockDataStore.jobs`, selected by `technicianId` (`backend/src/main/java/com/serviceforge/data/MockDataStore.java:64-68`).
- Invariant the code tries to hold: no two non-cancelled jobs of one technician overlap once 45 minutes of travel buffer is added (`backend/src/main/java/com/serviceforge/service/TechnicianAvailabilityService.java:30`, `backend/src/main/java/com/serviceforge/service/TechnicianAvailabilityService.java:67-72`, `backend/src/main/java/com/serviceforge/service/TechnicianAvailabilityService.java:102-106`).
- Protection: none. `bookJob` reads the technician's jobs (`:67`), checks overlap (`:69-72`) and saves (`:83-84`) with no `synchronized` and no lock, on a plain `ArrayList` (`backend/src/main/java/com/serviceforge/data/MockDataStore.java:26`, `backend/src/main/java/com/serviceforge/data/MockDataStore.java:90-93`), all in `backend/src/main/java/com/serviceforge/service/TechnicianAvailabilityService.java:58-85`. Not found in source code: any `synchronized`, `Lock` or concurrent collection in `TechnicianAvailabilityService.java` or around `jobs` (searched `synchronized|Lock|Concurrent` in `backend/src/main`; the only hits are in `PartService.java` and the `AtomicLong` at `backend/src/main/java/com/serviceforge/data/MockDataStore.java:28`). Two overlapping bookings arriving together can both pass the check; this is reasoned from the code, not reproduced (NEEDS-EVIDENCE for observed behaviour). No test exercises concurrent booking (Not found in source code: searched `Executor|Thread` in `backend/src/test/java/com/serviceforge/service/TechnicianAvailabilityServiceTest.java`); the concurrency tests that exist target reservations (`backend/src/test/java/com/serviceforge/controller/ReleaseReservationTest.java:169`).

### A3 MCP call budget (process-local)

- Members: E7. Invariant: no more than `maxCalls` backend-touching calls per process, and no more than 3 repeats of an identical failing call (`mcp-server/src/budget.ts:36-47`).
- Protection: none needed beyond the single-threaded Node event loop; the counter is incremented synchronously in `begin` (`mcp-server/src/budget.ts:48`). A new process starts with a fresh budget (`mcp-server/src/budget.ts:6`).

## Value objects and DTOs

### Java DTOs (`backend/src/main/java/com/serviceforge/dto`)

| DTO | Fields (type, validation) | Used by | Declaration |
|---|---|---|---|
| `ApiError` | `message` `String` final | every error body, 26 graph edges (`modernization/analyse/code-graph-raw.md`, god-node list) | `backend/src/main/java/com/serviceforge/dto/ApiError.java:3-14` |
| `BookJobRequest` | `technicianId` `Long` `@NotNull`; `customerName` `String` `@NotBlank`; `startTime` `LocalDateTime` `@NotNull`; `endTime` `LocalDateTime` `@NotNull`; all with getters and setters | `POST /api/jobs` | `backend/src/main/java/com/serviceforge/dto/BookJobRequest.java:8-53` (fields `:10-20`) |
| `JobBoardRow` | `id` `Long`, `customerName` `String`, `technicianName` `String`, `startTime` `LocalDateTime`, `endTime` `LocalDateTime`, `status` `JobStatus`; all final, no setters; has no `technicianId` | `GET /api/jobs` | `backend/src/main/java/com/serviceforge/dto/JobBoardRow.java:7-31` (fields `:8-13`) |
| `ReservationResult` | `requestId` `String`, `jobId` `Long`, `user` `String`, `notes` `String`, `createdAt` `String`, `reservations` `List<PartReservation>`; derived read-only `status` = status of the first row | `POST /api/jobs/{jobId}/reservations`, and the idempotency memory | `backend/src/main/java/com/serviceforge/dto/ReservationResult.java:8-55` (fields `:10-15`, derived `:47-50`) |
| `ReserveItemRequest` | `partId` `Long`, `quantity` `Integer`; both nullable until validated | one line of a job reserve | `backend/src/main/java/com/serviceforge/dto/ReserveItemRequest.java:3-23` (fields `:5-6`) |
| `ReserveRequest` | `requestId` `String`, `user` `String`, `notes` `String` (optional), `items` `List<ReserveItemRequest>` | `POST /api/jobs/{jobId}/reservations` | `backend/src/main/java/com/serviceforge/dto/ReserveRequest.java:6-44` (fields `:8-11`) |

### Other value types

| Type | Shape | Declaration |
|---|---|---|
| `CriticVerdict` (record) | `approved` `boolean`, `reason` `String`; factories `approve()` (reason `null`) and `reject(reason)` | `backend/src/main/java/com/serviceforge/service/CriticVerdict.java:4-13` |
| `RememberedRequest` (private record) | `fingerprint` `String`, `result` `ReservationResult` | `backend/src/main/java/com/serviceforge/service/PartService.java:45-46` |
| Parts row (untyped map) | keys `id`, `sku`, `name`, `quantityOnHand`, `stock` (same value), `available`, in that order | `backend/src/main/java/com/serviceforge/service/PartService.java:337-346` |
| Sku-route request body (untyped map) | `jobId`, `quantity`, read only when the JSON value is a number; anything else becomes `null` and then a 400 | `backend/src/main/java/com/serviceforge/controller/DispatchController.java:131-135` |
| Availability response (untyped map) | `technicianId`, `start`, `end`, `available`, `travelBufferMinutes` | `backend/src/main/java/com/serviceforge/controller/DispatchController.java:77-82` |
| `InvalidBookingException` | runtime exception, message only; signal for 400 | `backend/src/main/java/com/serviceforge/service/InvalidBookingException.java:7-11` |
| `CriticUnavailableException` | runtime exception with message and cause; signal for 503 | `backend/src/main/java/com/serviceforge/service/CriticUnavailableException.java:4-9` |
| `ReservationCritic` (interface) | `review(PartReservation, int availableForPart)` returning `CriticVerdict` | `backend/src/main/java/com/serviceforge/service/ReservationCritic.java:9-13` |

### Frontend interfaces (type-only, no behaviour)

| Interface | Fields | Declaration |
|---|---|---|
| `Job` | `id`, `technicianId`, `customerName`, `startTime`, `endTime` (strings are ISO local date-times), `status` | `frontend/src/app/models/job.model.ts:3-10` |
| `BookJobRequest` | `technicianId`, `customerName`, `startTime`, `endTime` | `frontend/src/app/models/job.model.ts:12-17` |
| `JobBoardRow` | `id`, `customerName`, `technicianName`, `startTime`, `endTime`, `status` | `frontend/src/app/models/job-board.model.ts:3-10` |
| `Part` | `sku`, `name`, `quantityOnHand`, `available` (omits `id` and `stock`) | `frontend/src/app/models/part.model.ts:1-6` |
| `PartReservation` | `id`, `sku`, `jobId`, `quantity`, optional `status` (omits `user`, `notes`, `requestId`, `createdAt`, `partId`, `decisionReason`) | `frontend/src/app/models/part.model.ts:8-14` |
| `Technician` | `id`, `name`, `region` | `frontend/src/app/models/technician.model.ts:1-5` |

### MCP value types

| Type | Shape | Declaration |
|---|---|---|
| `ToolResult` | `content` array of `{type: "text", text}`, optional `isError` | `mcp-server/src/confirm.ts:10` |
| `ToolError` | `Error` subclass carrying a model-safe message | `mcp-server/src/client.ts:7` |
| Tool inputs | `get_technician_availability` (`technicianId`, `start`, `end`), `get_part_stock` (optional `sku`), `list_reservations` (optional `sku`, `jobId`), `reserve_part` (`sku`, `jobId`, `quantity`, `confirmed`), `release_part` (`reservationId`, `confirmed`), `get_jobs` (none) | `mcp-server/src/server.ts:49-179` |

## Enumerations

| Enum | Values | Behaviour | Declaration |
|---|---|---|---|
| `JobStatus` | `SCHEDULED`, `COMPLETED`, `CANCELLED` | none; the job filter parses a request string with `valueOf` | `backend/src/main/java/com/serviceforge/model/JobStatus.java:3-7`, `backend/src/main/java/com/serviceforge/controller/DispatchController.java:59-66` |
| `ReservationStatus` | `HELD`, `CONFIRMED`, `REJECTED`, `RELEASED` | `isActive()` is true for `HELD` and `CONFIRMED` | `backend/src/main/java/com/serviceforge/model/ReservationStatus.java:4-11` |
| `Scope` (TypeScript union) | `"read"`, `"dispatch"` | selects whether the two write tools are registered | `mcp-server/src/scope.ts:5`, `mcp-server/src/server.ts:118` |
| `JobStatus` (TypeScript union) | `'SCHEDULED'`, `'COMPLETED'`, `'CANCELLED'` | mirrors the Java enum | `frontend/src/app/models/job.model.ts:1` |

### Reservation status transitions (read from the code)

| From | To | Trigger | Evidence |
|---|---|---|---|
| (new) | `HELD` | reserve (either route) | `backend/src/main/java/com/serviceforge/model/PartReservation.java:24` |
| `HELD` | `CONFIRMED` | `confirm` when the critic approves | `backend/src/main/java/com/serviceforge/service/PartService.java:243-245` |
| `HELD` | `REJECTED` | `confirm` when the critic rejects; stock freed because `REJECTED` is not active | `backend/src/main/java/com/serviceforge/service/PartService.java:245-248`, `backend/src/main/java/com/serviceforge/model/ReservationStatus.java:8-10` |
| `HELD`, `CONFIRMED` | `RELEASED` | `releaseHold` | `backend/src/main/java/com/serviceforge/service/PartService.java:257-259` |
| any | row deleted | `DELETE /api/reservations/{id}` | `backend/src/main/java/com/serviceforge/service/PartService.java:133-143` |

## Suspected injection

None found in the files read for this document.
