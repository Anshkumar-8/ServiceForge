# 07 Data

Status: draft

Subject: `backend/`, `frontend/`, `mcp-server/` at tag `legacy-frozen-v1`. Evidence tier: tier-1 (AST code graph, `modernization/analyse/code-graph-raw.md`) plus line reads. Entity detail comes from `modernization/analyse/domain-model.md`; PII flows from `modernization/scan/compliance-map.md`. Names follow `modernization/analyse/context-map.md` (contexts: Technician scheduling, Parts reservation, Dispatcher job board, Dispatcher MCP gateway).

## Summary

- There is no database. All business data lives in process memory of the backend and is lost on restart (`backend/src/main/java/com/serviceforge/data/MockDataStore.java:18-21`). Not found in source code: any JDBC, JPA, file or cache persistence (searched `Repository|JpaRepository|DataSource|jdbc|@Entity` in `backend/src/main`, `backend/pom.xml`).
- Three in-memory stores exist: `MockDataStore` (technicians, jobs, parts, job id sequence), the reservation ledger inside `PartService` (reservations, reservation id sequence, idempotency memory `remembered`), and the MCP server's process-local `CallBudget`.
- Four entities (Technician, Job, Part, PartReservation) held in three separate in-memory stores (MockDataStore, the reservation ledger, MCP CallBudget), four enumerations, six Java DTOs, six frontend interfaces.
- Consistency: one aggregate is protected (Reservation ledger, single monitor `lock`); the Technician schedule aggregate is declared but unprotected (no lock around check-then-save in `bookJob`). Concurrent behaviour was reasoned from code, not run (NEEDS-EVIDENCE for observed behaviour).
- Browser-side persistence: Not found in source code (searched `localStorage|sessionStorage|indexedDB|cookie` in `frontend/src`, `mcp-server/src`, `backend/src/main`).
- Personal data: customer name, technician name, reservation `user` and `notes` flow to any caller of the open API and to the MCP host and model; retention, consent and erasure rules are Not found in source code.

## Data stores

| Store | Container | Holds | Lifetime | Declaration |
|---|---|---|---|---|
| `MockDataStore` | backend | `technicians`, `jobs`, `parts` (plain `ArrayList`), `jobIdSequence` (`AtomicLong`) | process; seeded in `@PostConstruct` with 3 technicians, 3 jobs, 5 parts | `backend/src/main/java/com/serviceforge/data/MockDataStore.java:25-28`, `backend/src/main/java/com/serviceforge/data/MockDataStore.java:30-54` |
| Reservation ledger (inside `PartService`) | backend | `reservations`, `nextReservationId`, `remembered` idempotency map, `lock` | process; starts empty | `backend/src/main/java/com/serviceforge/service/PartService.java:37-43` |
| `CallBudget` | MCP server | `used`, `warned`, `failures`, `maxCalls` | MCP process; fresh budget per process | `mcp-server/src/budget.ts:20-27`, `mcp-server/src/budget.ts:6` |
| Angular frontend | Angular frontend | Type-only interfaces; component state only | page session | `frontend/src/app/models/job.model.ts:3-17` |

Reads of `MockDataStore` return an unmodifiable live view of the lists, not copies (`backend/src/main/java/com/serviceforge/data/MockDataStore.java:56-58`, `backend/src/main/java/com/serviceforge/data/MockDataStore.java:70-72`, `backend/src/main/java/com/serviceforge/data/MockDataStore.java:78-80`). The store is injected into `TechnicianAvailabilityService`, `JobBoardService`, `PartService`, `DefaultReservationCritic` and `DispatchController` and is the shared kernel across contexts (`modernization/analyse/context-map.md`, section Shared kernel and leaks).

## Entity model

```mermaid
erDiagram
    TECHNICIAN ||--o{ JOB : "technicianId"
    JOB ||--o{ PARTRESERVATION : "jobId"
    PART ||--o{ PARTRESERVATION : "sku / partId"
    MOCKDATASTORE ||--o{ TECHNICIAN : holds
    MOCKDATASTORE ||--o{ JOB : holds
    MOCKDATASTORE ||--o{ PART : holds
    PARTSERVICE_LEDGER ||--o{ PARTRESERVATION : holds
```

| Element | Source | Evidence |
|---|---|---|
| TECHNICIAN (id, name, region) | `backend/src/main/java/com/serviceforge/model/Technician.java:3-34` | fields at `:5-7` |
| JOB (id, technicianId, customerName, startTime, endTime, status) | `backend/src/main/java/com/serviceforge/model/Job.java:5-51` | fields at `:7-12` |
| PART (id, sku, name, quantityOnHand) | `backend/src/main/java/com/serviceforge/model/Part.java:3-38` | fields at `:5-8` |
| PARTRESERVATION (id, sku, jobId, quantity, partId, user, notes, requestId, createdAt, status, decisionReason) | `backend/src/main/java/com/serviceforge/model/PartReservation.java:11-96` | fields at `:14-25` |
| TECHNICIAN to JOB by `technicianId` (EXTRACTED, field and filter) | `backend/src/main/java/com/serviceforge/model/Job.java:8` | filter `backend/src/main/java/com/serviceforge/data/MockDataStore.java:64-68` |
| JOB to PARTRESERVATION by `jobId` (a reference by value; no foreign-key enforcement, lookup via `findJob`) | `backend/src/main/java/com/serviceforge/model/PartReservation.java:16` | `backend/src/main/java/com/serviceforge/service/PartService.java:111-116` |
| PART to PARTRESERVATION by `sku` and nullable `partId` | `backend/src/main/java/com/serviceforge/model/PartReservation.java:15`, `backend/src/main/java/com/serviceforge/model/PartReservation.java:18` | `backend/src/main/java/com/serviceforge/service/PartService.java:211` |
| MOCKDATASTORE holds TECHNICIAN, JOB, PART | `backend/src/main/java/com/serviceforge/data/MockDataStore.java:25-27` | lists declared |
| PARTSERVICE_LEDGER holds PARTRESERVATION (list `reservations`) | `backend/src/main/java/com/serviceforge/service/PartService.java:39` | field declaration |

The relations are conventions in field values; the code enforces none through types or a schema. Seed data and field nullability are in `modernization/analyse/domain-model.md` (E1 to E7, which also covers the non-entity state holders, not only the four entities). Notable facts:

- `Part.quantityOnHand` is `final` with no setter; stock is never decremented. Availability is derived as on-hand minus active reservation quantities for jobs that are not `CANCELLED` (`backend/src/main/java/com/serviceforge/model/Part.java:8`, `backend/src/main/java/com/serviceforge/service/PartService.java:326-335`).
- `Job.status` has one mutator, `setStatus` (`backend/src/main/java/com/serviceforge/model/Job.java:48-50`), with no production caller (searched `.setStatus(` in `backend/src/main`; hits at `backend/src/main/java/com/serviceforge/service/PartService.java:244-258` change a reservation). Every production job stays `SCHEDULED` (`backend/src/main/java/com/serviceforge/service/TechnicianAvailabilityService.java:83`).
- Three id sequences are independent: job ids (`AtomicLong`, `backend/src/main/java/com/serviceforge/data/MockDataStore.java:28`), reservation ids (`nextReservationId`, `backend/src/main/java/com/serviceforge/service/PartService.java:40`), part ids (seeded constants 1 to 5, `backend/src/main/java/com/serviceforge/data/MockDataStore.java:49-53`). `Part.id` can be null via the three-argument constructor (`backend/src/main/java/com/serviceforge/model/Part.java:18-20`).
- `PartReservation` is serialised with `@JsonInclude(NON_NULL)` (`backend/src/main/java/com/serviceforge/model/PartReservation.java:11`).

### Enumerations

| Enum | Values | Declaration |
|---|---|---|
| `JobStatus` (Java) | `SCHEDULED`, `COMPLETED`, `CANCELLED` | `backend/src/main/java/com/serviceforge/model/JobStatus.java:3-7` |
| `ReservationStatus` | `HELD`, `CONFIRMED`, `REJECTED`, `RELEASED`; `isActive()` true for `HELD` and `CONFIRMED` | `backend/src/main/java/com/serviceforge/model/ReservationStatus.java:4-11` |
| `JobStatus` (TypeScript union) | `'SCHEDULED'`, `'COMPLETED'`, `'CANCELLED'` | `frontend/src/app/models/job.model.ts:1` |
| `Scope` (TypeScript union) | `"read"`, `"dispatch"` | `mcp-server/src/scope.ts:5` |

### Reservation status transitions

```mermaid
stateDiagram-v2
    [*] --> HELD: reserve (either route)
    HELD --> CONFIRMED: confirm, critic approves
    HELD --> REJECTED: confirm, critic rejects
    HELD --> RELEASED: releaseHold
    CONFIRMED --> RELEASED: releaseHold
    HELD --> [*]: DELETE row removed
    CONFIRMED --> [*]: DELETE row removed
```

| Element | Source | Evidence |
|---|---|---|
| `[*]` to HELD | `backend/src/main/java/com/serviceforge/model/PartReservation.java:24` | initial status HELD |
| HELD to CONFIRMED | `backend/src/main/java/com/serviceforge/service/PartService.java:243-245` | critic approves |
| HELD to REJECTED | `backend/src/main/java/com/serviceforge/service/PartService.java:245-248` | critic rejects, `decisionReason` set at `:247` |
| HELD, CONFIRMED to RELEASED | `backend/src/main/java/com/serviceforge/service/PartService.java:257-259` | `releaseHold` |
| DELETE removes row at any status | `backend/src/main/java/com/serviceforge/service/PartService.java:133-143` | `release` removes from `reservations` |
| REJECTED and RELEASED are not active (stock freed) | `backend/src/main/java/com/serviceforge/model/ReservationStatus.java:8-10` | `isActive()` |

The diagram shows the HELD and CONFIRMED delete edges because DELETE applies at any status; the rows for REJECTED and RELEASED are also deletable by the same method.

## DTOs and wire shapes

| Type | Fields | Declaration |
|---|---|---|
| `ApiError` | `message` | `backend/src/main/java/com/serviceforge/dto/ApiError.java:3-14` |
| `BookJobRequest` | `technicianId` `@NotNull`, `customerName` `@NotBlank`, `startTime` `@NotNull`, `endTime` `@NotNull` | `backend/src/main/java/com/serviceforge/dto/BookJobRequest.java:8-53` |
| `JobBoardRow` | `id`, `customerName`, `technicianName`, `startTime`, `endTime`, `status` (no `technicianId`) | `backend/src/main/java/com/serviceforge/dto/JobBoardRow.java:7-31` |
| `ReservationResult` | `requestId`, `jobId`, `user`, `notes`, `createdAt`, `reservations`; derived `status` of first row | `backend/src/main/java/com/serviceforge/dto/ReservationResult.java:8-55` |
| `ReserveItemRequest` / `ReserveRequest` | `partId`, `quantity` / `requestId`, `user`, `notes`, `items` | `backend/src/main/java/com/serviceforge/dto/ReserveItemRequest.java:3-23`, `backend/src/main/java/com/serviceforge/dto/ReserveRequest.java:6-44` |
| Parts row (untyped map) | `id`, `sku`, `name`, `quantityOnHand`, `stock`, `available` | `backend/src/main/java/com/serviceforge/service/PartService.java:337-346` |
| Availability response (untyped map) | `technicianId`, `start`, `end`, `available`, `travelBufferMinutes` | `backend/src/main/java/com/serviceforge/controller/DispatchController.java:77-82` |

Frontend interfaces drop fields the backend sends: `Part` omits `id` and `stock`; `PartReservation` omits `user`, `notes`, `requestId`, `createdAt`, `partId`, `decisionReason` (`frontend/src/app/models/part.model.ts:1-14`, `backend/src/main/java/com/serviceforge/service/PartService.java:337-346`). Other frontend interfaces: `Job`, `BookJobRequest` (`frontend/src/app/models/job.model.ts:3-17`), `JobBoardRow` (`frontend/src/app/models/job-board.model.ts:3-10`), `Technician` (`frontend/src/app/models/technician.model.ts:1-5`).

## Consistency boundaries

```mermaid
flowchart LR
    subgraph backend
        subgraph A1["A1 Reservation ledger (protected by lock)"]
            PS["PartService"]
            RES["reservations / remembered"]
        end
        subgraph A2["A2 Technician schedule (unprotected)"]
            TAS["TechnicianAvailabilityService"]
            JOBS["MockDataStore.jobs"]
        end
        MDS["MockDataStore"]
    end
    subgraph MCPS["MCP server"]
        A3["A3 CallBudget"]
    end
    PS --> RES
    PS -->|"INFERRED read of Job, no lock"| JOBS
    TAS --> JOBS
    MDS --- JOBS
```

| Element | Source | Evidence |
|---|---|---|
| A1 / PartService / reservations, remembered | `backend/src/main/java/com/serviceforge/service/PartService.java:37-43` | one monitor `lock`, used by `listParts :61`, `listLowStock :75`, `getPart :87`, `reserve :109`, `release :134`, `listReservations :148`, `reserveForJob :170`, `confirm :229`, `releaseHold :255` (domain-model.md A1) |
| A2 / TechnicianAvailabilityService | `backend/src/main/java/com/serviceforge/service/TechnicianAvailabilityService.java:58-85` | `bookJob` reads, checks overlap (45-minute buffer, `:30`, `:67-72`) and saves with no synchronisation |
| MockDataStore.jobs plain `ArrayList` | `backend/src/main/java/com/serviceforge/data/MockDataStore.java:26`, `backend/src/main/java/com/serviceforge/data/MockDataStore.java:90-93` | `save` appends without lock |
| PartService reads Job without lock (INFERRED, DI plus call) | `backend/src/main/java/com/serviceforge/service/PartService.java:330-331` | `availableOf` uses `dataStore.findJob` |
| A3 CallBudget, MCP server | `mcp-server/src/budget.ts:20-63` | cap of `maxCalls` calls and 3 identical failures (`:36-47`); counter incremented in `begin` (`:48`) |
| MDS to JOBS | `backend/src/main/java/com/serviceforge/data/MockDataStore.java:26` | field |

Findings, carried as read:

1. A1 invariants: no over-reservation (check and add inside one synchronized block, `backend/src/main/java/com/serviceforge/service/PartService.java:109-128`, `backend/src/main/java/com/serviceforge/service/PartService.java:196-215`); one active reservation per job and part on the HTTP routes (`:117-119`, `:190-195`); one fingerprint per `requestId` (`:171-178`); all-or-none multi-part writes (`:209-215`). `status` and `decisionReason` are `volatile` (`backend/src/main/java/com/serviceforge/model/PartReservation.java:24-25`); `listReservations` returns live rows, not copies (`backend/src/main/java/com/serviceforge/service/PartService.java:152-156`).
2. Gap in A1: `release` removes the row but not the `remembered` entry, so a replay of the same `requestId` returns a result whose rows no longer exist (`backend/src/main/java/com/serviceforge/service/PartService.java:133-143`, `backend/src/main/java/com/serviceforge/service/PartService.java:219`). Code reading, not run. `remembered` entries are never removed (`backend/src/main/java/com/serviceforge/service/PartService.java:42-43`).
3. A2 has no protection: two overlapping bookings arriving together can both pass the check. Reasoned from code (searched `synchronized|Lock|Concurrent` in `backend/src/main`; only `PartService.java` and the `AtomicLong` at `backend/src/main/java/com/serviceforge/data/MockDataStore.java:28`). NEEDS-EVIDENCE for observed behaviour. No test exercises concurrent booking (searched `Executor|Thread` in `backend/src/test/java/com/serviceforge/service/TechnicianAvailabilityServiceTest.java`).
4. Cross-boundary gap: the ledger lock reads `jobs` while `bookJob` appends with no lock (`backend/src/main/java/com/serviceforge/service/PartService.java:330-331`, `backend/src/main/java/com/serviceforge/data/MockDataStore.java:90-93`).
5. No transaction manager exists; "transaction boundary" means the monitor only. Not found in source code: `@Transactional` (searched `Transactional` in `backend/src/main`).

## Personal data flows

Source: `modernization/scan/compliance-map.md`. Legal classification is not decided here. Storage is in memory only for every flow; backend logging of these fields: Not found in source code (searched `Logger|Slf4j|System.out` in `backend/src/main`).

```mermaid
flowchart LR
    UI["Angular frontend"] -->|"customerName (INFERRED HTTP edge)"| API["backend"]
    API --> STORE["MockDataStore"]
    CLIENT["Any API caller"] -->|"user, notes"| API
    API --> LEDGER["Reservation ledger"]
    API -->|"job board, jobs, reservations"| UI
    MCP["MCP server"] -->|"callBackend"| API
    MCP -->|"sanitised output"| HOST["MCP host and model"]
```

| Element | Source | Evidence |
|---|---|---|
| UI sends `customerName` (PII-01) | `frontend/src/app/technician-calendar/technician-calendar.component.ts:57`, `frontend/src/app/services/technician.service.ts:23-25` | POST of `BookJobRequest` |
| Backend entry, not-blank check | `backend/src/main/java/com/serviceforge/controller/JobController.java:25-26`, `backend/src/main/java/com/serviceforge/dto/BookJobRequest.java:13-14` | `@Valid` plus `@NotBlank` |
| Stored in `MockDataStore` | `backend/src/main/java/com/serviceforge/service/TechnicianAvailabilityService.java:83`, `backend/src/main/java/com/serviceforge/data/MockDataStore.java:90-93` | `Job` created and appended |
| Client supplies `user`, `notes` (PII-03, PII-04) | `backend/src/main/java/com/serviceforge/controller/ReservationController.java:31-34`, `backend/src/main/java/com/serviceforge/dto/ReserveRequest.java:7` | job-route request; the UI does not send them (`frontend/src/app/services/parts.service.ts:18-20`) |
| Stored in reservation ledger | `backend/src/main/java/com/serviceforge/service/PartService.java:211-215` | row creation; sku route stores "api" (`:125-126`) |
| Returned to UI (job board, jobs, reservations) | `backend/src/main/java/com/serviceforge/controller/DispatchController.java:68`, `backend/src/main/java/com/serviceforge/controller/DispatchController.java:151-158`, `backend/src/main/java/com/serviceforge/controller/TechnicianController.java:37-44` | whole model objects are returned, not field-filtered (`:42-43`) |
| Technician `name` on job board rows and in 409 message (PII-02) | `backend/src/main/java/com/serviceforge/service/JobBoardService.java:33-37`, `backend/src/main/java/com/serviceforge/service/TechnicianAvailabilityService.java:76-80` | name included in conflict text returned at `backend/src/main/java/com/serviceforge/controller/JobController.java:38-39` |
| MCP server calls backend | `mcp-server/src/server.ts:58`, `mcp-server/src/server.ts:114` | `get_jobs`, `list_reservations` |
| MCP output sanitised: email, card, phone redacted; instruction-like text replaced in notes; names left as is | `mcp-server/src/sanitize.ts:7-8`, `mcp-server/src/sanitize.ts:38-47` | applied at `mcp-server/src/server.ts:12-14` |

| Id | Field | Defined at | Exposed to |
|---|---|---|---|
| PII-01 | `customerName` | `backend/src/main/java/com/serviceforge/model/Job.java:9` | any caller of the open API on port 8080, any UI user, MCP host and model |
| PII-02 | technician `name` (and `region`, a label) | `backend/src/main/java/com/serviceforge/model/Technician.java:6-7` | same; seeded only, `setName` has no caller |
| PII-03 | reservation `user` (up to 100 characters) | `backend/src/main/java/com/serviceforge/model/PartReservation.java:19`, `backend/src/main/java/com/serviceforge/service/PartService.java:287-292` | any API caller, MCP host and model |
| PII-04 | reservation `notes` (up to 500 characters) | `backend/src/main/java/com/serviceforge/model/PartReservation.java:21`, `backend/src/main/java/com/serviceforge/service/PartService.java:294-296` | any API caller, MCP host and model |

Carried-forward scan notes, unchanged: the backend has no authentication, so exposure is any caller that can reach the port (searched `spring-security`, `authenticat`, `authoriz`, `bearer` in `backend/`). The three card-number scanner hits are SVG path coordinates and false positives (`frontend/src/app/how-it-works/how-it-works.component.html:45`, `frontend/src/app/how-it-works/how-it-works.component.html:49`, `frontend/src/app/how-it-works/how-it-works.component.html:115`). Retention and deletion rules: Not found in source code (searched `retention`, `purge`, `delete` on jobs or technicians in `backend/src/main`); a reservation can be removed by id (`backend/src/main/java/com/serviceforge/service/PartService.java:133-144`), jobs have no delete path. Consent, access or erasure: Not found in source code (searched `consent`, `gdpr`, `erase`, `export`). Regulated data (payment card fields, government ids, health, date of birth, postal address, email, phone as stored fields, credentials, geolocation): Not found in source code per `modernization/scan/compliance-map.md`, section Regulated data not found.

## Traceability

| Claim | Source | Evidence |
|---|---|---|
| No database; in-memory, reset on restart | `backend/src/main/java/com/serviceforge/data/MockDataStore.java:18-21` | class comment |
| Seed: 3 technicians, 3 jobs, 5 parts | `backend/src/main/java/com/serviceforge/data/MockDataStore.java:32-53` | `seed()` |
| Job id sequence atomic | `backend/src/main/java/com/serviceforge/data/MockDataStore.java:28`, `backend/src/main/java/com/serviceforge/data/MockDataStore.java:95-97` | `AtomicLong.getAndIncrement` |
| Ledger fields and lock | `backend/src/main/java/com/serviceforge/service/PartService.java:37-43` | declarations |
| Stock never decremented | `backend/src/main/java/com/serviceforge/model/Part.java:8` | `final int` |
| Availability derived | `backend/src/main/java/com/serviceforge/service/PartService.java:326-335` | `availableOf` |
| Reservation id sequence separate | `backend/src/main/java/com/serviceforge/service/PartService.java:40` | `nextReservationId` |
| MCP CallBudget state | `mcp-server/src/budget.ts:20-27` | fields |
| Frontend models | `frontend/src/app/models/part.model.ts:1-14` | interfaces |
| PII flows PII-01 to PII-04 | `modernization/scan/compliance-map.md` | flows table |
| Graph-derived arrows are INFERRED (HTTP, DI); the A1 to Job read is a call edge confirmed by reading | `modernization/analyse/code-graph-raw.md` | stats: 324 edges, 45 INFERRED, 69 AMBIGUOUS |
| No browser storage | NEEDS-EVIDENCE beyond search | searched `localStorage|sessionStorage|indexedDB|cookie` in `frontend/src`, `mcp-server/src`, `backend/src/main`: no match |

## Open questions

1. Does a concurrent pair of overlapping `POST /api/jobs` requests produce two stored jobs? Reasoned from code, never reproduced (NEEDS-EVIDENCE).
2. What body does Spring return for a failed `@Valid` on `BookJobRequest`, and does the frontend read it correctly? No handler maps it to `ApiError` (searched `MethodArgumentNotValid` in `backend/src`); not run (NEEDS-EVIDENCE).
3. Is the `remembered` replay after `DELETE` an intended behaviour? Code reading only.
4. Is any retention or erasure requirement expected for `customerName`, `user` and `notes`? None found in source.

## Suspected injection

None found in the files read for this section.
