# Dead-code analysis (as-is)

Input: `modernization/analyse/dead-code-candidates-raw.md` (made by `scripts/re/dead-code.mjs` from the tier-1 graph and the entry points). Every `CANDIDATE` and `TEST-ONLY` row was verified by opening the cited source and searching the call sites in `backend/src/main`, `frontend/src`, `mcp-server/src` and the test sources. The raw verdicts were not trusted. Exclusion is not deletion: nothing is removed from the legacy tree; the exclusion list tells the feature-catalog step what it must not cover.

## Reachability summary

Matches the raw file: 171 of 263 graph nodes are reachable from 39 entry points; 68 are unreached: 13 `CANDIDATE`, 16 `TEST-ONLY`, 39 `FALSE-POSITIVE`.

Entry-point kinds (39): main 3, HTTP 15, exception-handler 5, MCP tool 6, framework lifecycle 3, UI component 6, Angular module 1 (list in `modernization/analyse/code-graph.md`, section Entry points).

Outcome after verification of the 68 unreached nodes:

| Verdict | Nodes | Meaning |
|---|---|---|
| Reached in production, parser missed the edge | 27 of the 29 `CANDIDATE` and `TEST-ONLY` rows | the graph does not follow method references, constructor parameter properties, interface injection, template bindings or `@PostConstruct` |
| Unused, no caller anywhere | 1 `CANDIDATE` row (`CallBudget#callsUsed`) | exclusion list |
| Test-only | 1 `TEST-ONLY` row (`PartService#reserve/3`) | test-only section |
| Cleared by the false-positive checks | 36 of the 39 `FALSE-POSITIVE` rows | false-positives section |
| Raw false positive that my verification overturns | 3 of the 39 (`Technician#setName`, `Technician#setRegion`, `Job#setStatus`) | two to the exclusion list, one to test-only |

Beyond graph nodes, the same reading found four members the graph does not model that are also unused (exclusion list, X4 to X7).

## Exclusion list

Seven entries. Classification vocabulary: `unreachable`, `deprecated`, `superseded`. No `@Deprecated` and no superseded pair was found (Not found in source code: searched `@Deprecated` and `Deprecated` in `backend/src/main`, `frontend/src`, `mcp-server/src`).

The four checks are: D = dynamic dispatch (reflection, factory, lookup, AMBIGUOUS edge), C = config-driven or framework-invoked, T = test-only, E = called from outside (public endpoint, MCP tool, external client).

| ID | Node | Classification | Reason | Evidence | Four checks |
|---|---|---|---|---|---|
| X1 | `mcp-server/src/budget.ts::CallBudget#callsUsed` (getter) | unreachable | public accessor of the call counter; no reader exists | declared `mcp-server/src/budget.ts:30-32`; Not found in source code (searched `callsUsed` in `mcp-server/src`, `backend/src`, `frontend/src`; the only other hit is the untracked build output `mcp-server/dist/budget.js`, which is not part of the tag) | D: no reflection or dynamic property access in `mcp-server/src`; C: none; T: no test reads it (`mcp-server/src/budget.test.ts` does not mention it); E: the package is an executable (`mcp-server/package.json` `main` is `dist/index.js`), not a library |
| X2 | `com.serviceforge.model.Technician#setName/1` | unreachable | `Technician` is only ever serialised in responses; nothing binds a request body to it and no code calls the setter | `backend/src/main/java/com/serviceforge/model/Technician.java:23-25`; request bodies are `Map`, `BookJobRequest`, `ReserveRequest` only (`backend/src/main/java/com/serviceforge/controller/DispatchController.java:131`, `backend/src/main/java/com/serviceforge/controller/JobController.java:26`, `backend/src/main/java/com/serviceforge/controller/ReservationController.java:32`); Not found in source code (searched `setName(` and `setRegion(` in `backend/src`, `frontend/src`) | D: none; C: Jackson does not call setters when serialising, so the raw "serialised model" clearance does not apply; T: no test calls it; E: no endpoint accepts a technician |
| X3 | `com.serviceforge.model.Technician#setRegion/1` | unreachable | same as X2 | `backend/src/main/java/com/serviceforge/model/Technician.java:31-33` | same as X2 |
| X4 | `Part(String sku, String name, int quantityOnHand)` constructor (not a graph node) | unreachable | every `new Part(` call passes four arguments | `backend/src/main/java/com/serviceforge/model/Part.java:18-20`; calls `backend/src/main/java/com/serviceforge/data/MockDataStore.java:49-53`, `backend/src/test/java/com/serviceforge/controller/Feature4LowStockApiTest.java:271` | D, C, T, E: none found (searched `new Part(` in `backend/src`) |
| X5 | `PartReservation(Long id, String sku, Long jobId, int quantity)` constructor (not a graph node) | unreachable | every `new PartReservation(` call passes eight arguments | `backend/src/main/java/com/serviceforge/model/PartReservation.java:27-29`; calls `backend/src/main/java/com/serviceforge/service/PartService.java:125`, `backend/src/main/java/com/serviceforge/service/PartService.java:211` | D, C, T, E: none found (searched `new PartReservation(` in `backend/src`; no test constructs one) |
| X6 | field `DispatchController.dataStore` (not a graph node) | unreachable | injected and stored, never read | `backend/src/main/java/com/serviceforge/controller/DispatchController.java:31`, `backend/src/main/java/com/serviceforge/controller/DispatchController.java:38` | D, C, T, E: none; the controller still needs its other three constructor parameters |
| X7 | property `serviceforge.cors.allowed-origin` | unreachable (dead configuration) | no `@Value`, `Environment` or properties binding reads it; the CORS origin is a literal | `backend/src/main/resources/application.properties:4-5`, `backend/src/main/java/com/serviceforge/ServiceForgeApplication.java:21-23`; Not found in source code (searched `@Value`, `Environment`, `allowed-origin`, `ConfigurationProperties` in `backend/src`) | D: none; C: Spring does not read arbitrary properties without a binding; T: none; E: none |

What the feature catalog must not cover: a "read call count" capability (X1), editing a technician (X2, X3), a part without a numeric id (X4), a reservation without part, user or request id (X5), and configurable CORS origin (X7). X6 is an implementation detail with no feature.

## Test-only code

Production-unreachable members that tests still use.

| Node | Test use | Evidence | Scope recommendation |
|---|---|---|---|
| `PartService#reserve(String, Long, Integer)` (three-argument overload, `enforceOneActivePerJobPart = false`) | the only callers are the reservation race tests | declared `backend/src/main/java/com/serviceforge/service/PartService.java:93-95`; calls `backend/src/test/java/com/serviceforge/controller/ReleaseReservationTest.java:167`, `backend/src/test/java/com/serviceforge/controller/ReleaseReservationTest.java:186`. The HTTP route always passes `true` (`backend/src/main/java/com/serviceforge/controller/DispatchController.java:135`), so the branch "stack several holds for one job and part" is never taken in production | keep out of the feature catalog; keep as a test seam |
| `Job#setStatus/1` | tests put jobs into `CANCELLED` or `COMPLETED` to exercise the reservation rules | declared `backend/src/main/java/com/serviceforge/model/Job.java:48-50`; callers only in tests (`backend/src/test/java/com/serviceforge/controller/Feature2ReservationApiTest.java`, `backend/src/test/java/com/serviceforge/controller/Feature4LowStockApiTest.java`, as listed in the raw row); Not found in source code: a production caller (searched `.setStatus(` in `backend/src/main`, three hits all on reservations, `backend/src/main/java/com/serviceforge/service/PartService.java:244-258`) | keep out of the catalog: no "cancel or complete a job" feature exists; keep as a test seam. The branches that depend on a `CANCELLED` job (`backend/src/main/java/com/serviceforge/service/PartService.java:331`, `backend/src/main/java/com/serviceforge/service/TechnicianAvailabilityService.java:70`) are reachable in production only if some future code sets that status |
| `PartService(MockDataStore)` single-argument constructor | builds the default critic for tests ("Used by existing tests") | `backend/src/main/java/com/serviceforge/service/PartService.java:48-51`; callers `backend/src/test/java/com/serviceforge/controller/ReleaseReservationTest.java:46`, `backend/src/test/java/com/serviceforge/service/Feature4LowStockServiceTest.java:25`, and others | keep as a test seam; Spring uses the `@Autowired` two-argument constructor (`backend/src/main/java/com/serviceforge/service/PartService.java:53-57`) |
| Replaceable `ReservationCritic` | tests inject lambda critics to force reject and unavailable outcomes | `backend/src/test/java/com/serviceforge/controller/Feature2ReservationApiTest.java:467`, `backend/src/test/java/com/serviceforge/service/Feature2ReservationServiceTest.java:74` | the interface is production code (injected at `backend/src/main/java/com/serviceforge/service/PartService.java:53-57`); the stubs are test-only |
| `MockDataStore#seed()` explicit calls | tests call it directly | `backend/src/test/java/com/serviceforge/controller/Feature2ReservationApiTest.java:67` | not test-only: it is also the `@PostConstruct` start-up hook (`backend/src/main/java/com/serviceforge/data/MockDataStore.java:30-31`) |

## False positives

All 39 rows of the raw false-positive set, grouped, with the check that cleared them. The raw "test refs" column lists backend test files for some frontend rows; those are name collisions (for example a `Job` type in TypeScript and Java), not evidence.

### Group A: serialised or bound Java model and DTO members (28 rows)

Cleared by check C (Jackson serialises getters and binds setters of request and response types). Request types are bound at `backend/src/main/java/com/serviceforge/controller/JobController.java:26` (`BookJobRequest`) and `backend/src/main/java/com/serviceforge/controller/ReservationController.java:32` (`ReserveRequest`, which contains `ReserveItemRequest`); response types are returned from handlers.

| Node | Check and evidence |
|---|---|
| `ApiError#getMessage/0` | C: every error body (`backend/src/main/java/com/serviceforge/dto/ApiError.java:11-13`); frontend reads `err.error.message` (`frontend/src/app/parts-reservation/parts-reservation.component.ts:95`) |
| `BookJobRequest#setCustomerName/1`, `#setEndTime/1`, `#setStartTime/1`, `#setTechnicianId/1` | C: deserialisation of the `POST /api/jobs` body (`backend/src/main/java/com/serviceforge/dto/BookJobRequest.java:26-52`) |
| `JobBoardRow#getCustomerName/0`, `#getEndTime/0`, `#getTechnicianName/0` | C: serialised by `GET /api/jobs` (`backend/src/main/java/com/serviceforge/dto/JobBoardRow.java:26-29`) |
| `ReservationResult#getCreatedAt/0`, `#getNotes/0`, `#getRequestId/0`, `#getReservations/0`, `#getUser/0` | C: serialised by `POST /api/jobs/{jobId}/reservations` (`backend/src/main/java/com/serviceforge/dto/ReservationResult.java:27-53`); E: this endpoint has no in-subject caller but is public |
| `ReserveItemRequest#setPartId/1`, `#setQuantity/1` | C: deserialisation of items (`backend/src/main/java/com/serviceforge/dto/ReserveItemRequest.java:12-22`) |
| `ReserveRequest#setItems/1`, `#setNotes/1`, `#setRequestId/1`, `#setUser/1` | C: deserialisation of the job-route body (`backend/src/main/java/com/serviceforge/dto/ReserveRequest.java:17-43`) |
| `Job#getCustomerName/0` | C: `Job` is serialised by `POST /api/jobs` and `GET /api/technicians/{id}/jobs` (`backend/src/main/java/com/serviceforge/model/Job.java:32-34`, `backend/src/main/java/com/serviceforge/controller/TechnicianController.java:42-43`) |
| `Job#setStatus/1` | raw cleared as "serialised model"; verification overturns it (nothing deserialises `Job`; no production caller). See Test-only code |
| `JobStatus` (enum) | C and used in code: values compared in `backend/src/main/java/com/serviceforge/service/PartService.java:113`; parsed by `valueOf` (`backend/src/main/java/com/serviceforge/controller/DispatchController.java:62`) |
| `PartReservation#getDecisionReason/0`, `#getRequestId/0` | C: serialised when non-null (`backend/src/main/java/com/serviceforge/model/PartReservation.java:72-91`, `backend/src/main/java/com/serviceforge/model/PartReservation.java:11`) |
| `ReservationStatus` (enum) | C and used in code (`backend/src/main/java/com/serviceforge/service/PartService.java:231`, `backend/src/main/java/com/serviceforge/service/PartService.java:244`) |
| `Technician#getRegion/0` | C: serialised by `GET /api/technicians` (`backend/src/main/java/com/serviceforge/model/Technician.java:27-29`); shown in the UI (`frontend/src/app/technician-calendar/technician-calendar.component.html:9`) |
| `Technician#setName/1`, `Technician#setRegion/1` | raw cleared as "serialised model"; verification overturns it (no deserialisation of `Technician`). See exclusion list X2 and X3 |

### Group B: framework-managed bean (1 row)

| Node | Check and evidence |
|---|---|
| `ServiceForgeApplication#corsConfigurer/0` | C: `@Bean` method invoked by Spring when the context starts (`backend/src/main/java/com/serviceforge/ServiceForgeApplication.java:16-17`) |

### Group C: frontend type-only interfaces (7 rows)

Cleared by check C (Angular type used in component and service signatures; erased at build time). Declaration lines are in the raw rows.

| Node | Use evidence |
|---|---|
| `models/job-board.model.ts::JobBoardRow` | `frontend/src/app/job-board/job-board.component.ts:3`, `frontend/src/app/services/job-board.service.ts:5` |
| `models/job.model.ts::BookJobRequest` | `frontend/src/app/technician-calendar/technician-calendar.component.ts:55` |
| `models/job.model.ts::Job` | `frontend/src/app/technician-calendar/technician-calendar.component.ts:15` |
| `models/job.model.ts::JobStatus` | `frontend/src/app/models/job-board.model.ts:1` |
| `models/part.model.ts::Part` | `frontend/src/app/parts-reservation/parts-reservation.component.ts:12` |
| `models/part.model.ts::PartReservation` | `frontend/src/app/parts-reservation/parts-reservation.component.ts:13` |
| `models/technician.model.ts::Technician` | `frontend/src/app/technician-calendar/technician-calendar.component.ts:13` |

### Group D: Angular injectable services (3 rows)

Cleared by check C (`@Injectable({ providedIn: 'root' })`, constructed by the Angular injector and injected through a constructor parameter).

| Node | Evidence |
|---|---|
| `services/job-board.service.ts::JobBoardService` | `frontend/src/app/services/job-board.service.ts:7-8`, injected at `frontend/src/app/job-board/job-board.component.ts:41` |
| `services/parts.service.ts::PartsService` | `frontend/src/app/services/parts.service.ts:7-8`, injected at `frontend/src/app/parts-reservation/parts-reservation.component.ts:22` |
| `services/technician.service.ts::TechnicianService` | `frontend/src/app/services/technician.service.ts:8-9`, injected at `frontend/src/app/technician-calendar/technician-calendar.component.ts:22` |

Total published: 28 + 1 + 7 + 3 = 39, equal to the raw file.

## Verification log

One entry per raw `CANDIDATE` (13) and `TEST-ONLY` (16) row.

### CANDIDATE rows

| Node | What I opened | Conclusion |
|---|---|---|
| `JobBoardService#toRow/1` | `backend/src/main/java/com/serviceforge/service/JobBoardService.java:23-38` | called as the method reference `this::toRow` at line 28; not dead (method references are not call edges in the graph) |
| `HowItWorksComponent#cellFill/2` | `frontend/src/app/how-it-works/how-it-works.component.ts:14-18`; searched `cellFill` in `frontend/src` | bound in a template at `frontend/src/app/how-it-works/how-it-works.component.html:129`; not dead (check C, Angular binding) |
| `JobBoardService#constructor/1` (Angular) | `frontend/src/app/services/job-board.service.ts:11` | Angular injector calls it; not dead |
| `PartsService#constructor/1` | `frontend/src/app/services/parts.service.ts:12` | same |
| `TechnicianService#constructor/1` | `frontend/src/app/services/technician.service.ts:13` | same |
| `PartsService#getParts/0` | `frontend/src/app/services/parts.service.ts:14-16`; searched `getParts` in `frontend/src` | called at `frontend/src/app/parts-reservation/parts-reservation.component.ts:30`; not dead |
| `TechnicianService#getTechnicians/0` | `frontend/src/app/services/technician.service.ts:15-17` | called at `frontend/src/app/technician-calendar/technician-calendar.component.ts:25`; not dead |
| `CallBudget#callsUsed/0` | `mcp-server/src/budget.ts:30-32`; searched `callsUsed` in `mcp-server/src`, `backend/src`, `frontend/src` | no reader; confirmed dead, exclusion X1 |
| `CallBudget#constructor/2` | `mcp-server/src/budget.ts:25-28`; searched `new CallBudget` | called at `mcp-server/src/index.ts:17` and as a default argument at `mcp-server/src/server.ts:44`; not dead |
| `client.ts::Fetch` (type alias) | `mcp-server/src/client.ts:9` | used as a parameter type at `mcp-server/src/client.ts:38`; not dead (type-only) |
| `client.ts::ToolError` | `mcp-server/src/client.ts:7` | thrown at `mcp-server/src/client.ts:58` and tested with `instanceof` at `mcp-server/src/server.ts:29`; not dead |
| `confirm.ts::ToolResult` | `mcp-server/src/confirm.ts:10` | used in `mcp-server/src/server.ts:12`, `mcp-server/src/server.ts:20` and `mcp-server/src/confirm.ts:13`; not dead (type-only) |
| `scope.ts::Scope` | `mcp-server/src/scope.ts:5` | used in `mcp-server/src/server.ts:44` and `mcp-server/src/scope.ts:10`; not dead (type-only) |

### TEST-ONLY rows

| Node | What I opened | Conclusion |
|---|---|---|
| `MockDataStore#seed/0` | `backend/src/main/java/com/serviceforge/data/MockDataStore.java:30-54` | `@PostConstruct`, invoked by Spring at start-up; tests also call it. Reached in production; not test-only |
| `CriticVerdict#approve/0` | `backend/src/main/java/com/serviceforge/service/CriticVerdict.java:6-8`; searched `CriticVerdict.approve` | called at `backend/src/main/java/com/serviceforge/service/DefaultReservationCritic.java:39`, which is reached through `PartService#confirm` and the injected `ReservationCritic`; not test-only |
| `CriticVerdict#reject/1` | `backend/src/main/java/com/serviceforge/service/CriticVerdict.java:10-12` | called at `backend/src/main/java/com/serviceforge/service/DefaultReservationCritic.java:26`, `backend/src/main/java/com/serviceforge/service/DefaultReservationCritic.java:30`, `backend/src/main/java/com/serviceforge/service/DefaultReservationCritic.java:34`, `backend/src/main/java/com/serviceforge/service/DefaultReservationCritic.java:37`; not test-only |
| `DefaultReservationCritic#review/2` | `backend/src/main/java/com/serviceforge/service/DefaultReservationCritic.java:14-40`, `backend/src/main/java/com/serviceforge/service/PartService.java:53-57`, `backend/src/main/java/com/serviceforge/service/PartService.java:238` | `@Component`, the only `ReservationCritic` implementation, injected into `PartService` and called by `confirm`; the graph has the interface edge only (dynamic dispatch, check D). Reached in production; not test-only |
| `PartService#reserve/3` | `backend/src/main/java/com/serviceforge/service/PartService.java:93-95`; searched `.reserve(` in `backend/src` | only `ReleaseReservationTest` calls it (`backend/src/test/java/com/serviceforge/controller/ReleaseReservationTest.java:167`, `backend/src/test/java/com/serviceforge/controller/ReleaseReservationTest.java:186`); production calls the four-argument overload (`backend/src/main/java/com/serviceforge/controller/DispatchController.java:135`). Confirmed test-only |
| `JobBoardService#getJobs/2` (Angular) | `frontend/src/app/services/job-board.service.ts:13-22` | called at `frontend/src/app/job-board/job-board.component.ts:52`; also in the two spec files. Reached in production |
| `PartsService#confirm/1` | `frontend/src/app/services/parts.service.ts:26-28` | called at `frontend/src/app/parts-reservation/parts-reservation.component.ts:61`; the backend test files in the raw "test refs" column are name collisions. Reached in production |
| `PartsService#getReservations/0` | `frontend/src/app/services/parts.service.ts:22-24` | called at `frontend/src/app/parts-reservation/parts-reservation.component.ts:53`. Reached in production |
| `PartsService#release/1` | `frontend/src/app/services/parts.service.ts:30-32` | called at `frontend/src/app/parts-reservation/parts-reservation.component.ts:80`. Reached in production |
| `PartsService#reserve/3` | `frontend/src/app/services/parts.service.ts:18-20` | called at `frontend/src/app/parts-reservation/parts-reservation.component.ts:42`. Reached in production |
| `TechnicianService#bookJob/1` | `frontend/src/app/services/technician.service.ts:23-25` | called at `frontend/src/app/technician-calendar/technician-calendar.component.ts:63`. Reached in production |
| `TechnicianService#getJobsForTechnician/1` | `frontend/src/app/services/technician.service.ts:19-21` | called at `frontend/src/app/technician-calendar/technician-calendar.component.ts:43`. Reached in production |
| `CallBudget` (class) | `mcp-server/src/budget.ts:20-63` | instantiated at `mcp-server/src/index.ts:17`; used as a type at `mcp-server/src/server.ts:6`. Reached in production |
| `CallBudget#begin/1` | `mcp-server/src/budget.ts:35-54` | called at `mcp-server/src/server.ts:21`. Reached in production |
| `CallBudget#failed/1` | `mcp-server/src/budget.ts:60-62` | called at `mcp-server/src/server.ts:28`. Reached in production |
| `CallBudget#succeeded/1` | `mcp-server/src/budget.ts:56-58` | called at `mcp-server/src/server.ts:25`. Reached in production |

### Endpoints with no in-subject caller (kept, not excluded)

Check E (called from outside) keeps these in scope; they are public API.

| Endpoint | Evidence of no in-subject caller | Why kept |
|---|---|---|
| `POST /api/jobs/{jobId}/reservations` | Not found in source code (searched `jobs/${` and `/reservations` call paths in non-test `frontend/src`, `mcp-server/src`); the "How it works" page describes it as a second route set the screen does not call (`frontend/src/app/how-it-works/how-it-works.component.html:161`) | public HTTP route, E |
| `POST /api/reservations/{id}/release` | same search; same page | public HTTP route, E |
| `GET /api/parts/low-stock` | Not found in source code (searched `low-stock`); listed as "API only" (`frontend/src/app/how-it-works/how-it-works.component.html:155`) | public HTTP route, E |
| `GET /api/technicians/{id}` | Not found in source code (searched `technicians/${` with no `/jobs` suffix in non-test sources; `getTechnician` has no client) | public HTTP route, E |

## Suspected injection

None found in the files read for this document.
