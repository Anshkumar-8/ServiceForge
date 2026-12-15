# Code graph (enriched)

This file enriches `modernization/analyse/code-graph-raw.md`; it does not replace it. Counts come from the raw file. Where I read the source to settle something the parser could not, the line says so and the label is mine (INFERRED by reading), not the tool's.

## Evidence tier

**tier-1: tree-sitter AST (web-tree-sitter 0.25.10, tree-sitter-wasms 0.1.13)**, as declared in the raw file. Communities are the declared packages and folders, not an algorithmic clustering. Graph size: 263 nodes (49 types, 185 methods and accessors, 23 TypeScript modules, 6 MCP registrations), 324 edges, 39 entry points, 26 unresolved dispatch points. Step 0 outputs were present and not re-run.

## Entry points

Copied from the raw table (39). Backend entries cite the handler line; the 15 HTTP routes are the whole public API of the backend.

| Kind | Count | Entries | Evidence |
|---|---|---|---|
| main | 3 | Spring Boot `main`; MCP server stdio; Angular bootstrap | `backend/src/main/java/com/serviceforge/ServiceForgeApplication.java:12`, `mcp-server/src/index.ts:1`, `frontend/src/main.ts:1` |
| HTTP | 15 | see table below | see table below |
| exception-handler | 5 | `DispatchController#unreadableBody`; `ReservationController#badRequest`, `#notFound`, `#conflict`, `#criticUnavailable` | `backend/src/main/java/com/serviceforge/controller/DispatchController.java:146`, `backend/src/main/java/com/serviceforge/controller/ReservationController.java:47`, `backend/src/main/java/com/serviceforge/controller/ReservationController.java:56`, `backend/src/main/java/com/serviceforge/controller/ReservationController.java:61`, `backend/src/main/java/com/serviceforge/controller/ReservationController.java:66` |
| MCP tool | 6 | `get_jobs`, `get_technician_availability`, `get_part_stock`, `list_reservations`, `reserve_part`, `release_part` | `mcp-server/src/server.ts:49`, `mcp-server/src/server.ts:61`, `mcp-server/src/server.ts:83`, `mcp-server/src/server.ts:98`, `mcp-server/src/server.ts:119`, `mcp-server/src/server.ts:148` |
| framework lifecycle | 3 | `ngOnInit` of `JobBoardComponent`, `PartsReservationComponent`, `TechnicianCalendarComponent` | `frontend/src/app/job-board/job-board.component.ts:43`, `frontend/src/app/parts-reservation/parts-reservation.component.ts:24`, `frontend/src/app/technician-calendar/technician-calendar.component.ts:24` |
| UI component | 6 | `app-root`, `app-dashboard`, `app-how-it-works`, `app-job-board`, `app-parts-reservation`, `app-technician-calendar` | `frontend/src/app/app.component.ts:8`, `frontend/src/app/dashboard/dashboard.component.ts:8`, `frontend/src/app/how-it-works/how-it-works.component.ts:9`, `frontend/src/app/job-board/job-board.component.ts:33`, `frontend/src/app/parts-reservation/parts-reservation.component.ts:10`, `frontend/src/app/technician-calendar/technician-calendar.component.ts:11` |
| Angular module | 1 | `AppModule` | `frontend/src/app/app.module.ts:41` |

HTTP routes (15):

| Route | Handler | Evidence |
|---|---|---|
| `GET /api/jobs` | `DispatchController#getJobs/2` | `backend/src/main/java/com/serviceforge/controller/DispatchController.java:44` |
| `GET /api/technicians/{id}/availability` | `DispatchController#getAvailability/3` | `backend/src/main/java/com/serviceforge/controller/DispatchController.java:72` |
| `GET /api/parts` | `DispatchController#getParts/0` | `backend/src/main/java/com/serviceforge/controller/DispatchController.java:93` |
| `GET /api/parts/low-stock` | `DispatchController#getLowStockParts/1` | `backend/src/main/java/com/serviceforge/controller/DispatchController.java:102` |
| `GET /api/parts/{sku}` | `DispatchController#getPart/1` | `backend/src/main/java/com/serviceforge/controller/DispatchController.java:121` |
| `POST /api/parts/{sku}/reservations` | `DispatchController#reservePart/2` | `backend/src/main/java/com/serviceforge/controller/DispatchController.java:130` |
| `GET /api/reservations` | `DispatchController#listReservations/2` | `backend/src/main/java/com/serviceforge/controller/DispatchController.java:151` |
| `DELETE /api/reservations/{id}` | `DispatchController#releaseReservation/1` | `backend/src/main/java/com/serviceforge/controller/DispatchController.java:162` |
| `POST /api/jobs` | `JobController#bookJob/1` | `backend/src/main/java/com/serviceforge/controller/JobController.java:25` |
| `POST /api/jobs/{jobId}/reservations` | `ReservationController#reserve/2` | `backend/src/main/java/com/serviceforge/controller/ReservationController.java:31` |
| `POST /api/reservations/{id}/confirm` | `ReservationController#confirm/1` | `backend/src/main/java/com/serviceforge/controller/ReservationController.java:36` |
| `POST /api/reservations/{id}/release` | `ReservationController#release/1` | `backend/src/main/java/com/serviceforge/controller/ReservationController.java:42` |
| `GET /api/technicians` | `TechnicianController#getAllTechnicians/0` | `backend/src/main/java/com/serviceforge/controller/TechnicianController.java:25` |
| `GET /api/technicians/{id}` | `TechnicianController#getTechnician/1` | `backend/src/main/java/com/serviceforge/controller/TechnicianController.java:30` |
| `GET /api/technicians/{id}/jobs` | `TechnicianController#getJobsForTechnician/1` | `backend/src/main/java/com/serviceforge/controller/TechnicianController.java:37` |

Entry points the graph does not model: the `@PostConstruct` seed method (`backend/src/main/java/com/serviceforge/data/MockDataStore.java:30-31`) and the `@Bean` CORS configuration (`backend/src/main/java/com/serviceforge/ServiceForgeApplication.java:16-17`), both framework-invoked at start-up.

## Modules and coupling

Module dependency edges, copied from the raw table (counts are edge counts):

| From | To | Edges | Kinds |
|---|---|---|---|
| `com.serviceforge.controller` | `com.serviceforge.data` | 1 | DI |
| `com.serviceforge.controller` | `com.serviceforge.dto` | 30 | instantiates, direct |
| `com.serviceforge.controller` | `com.serviceforge.service` | 22 | DI |
| `com.serviceforge.data` | `com.serviceforge.dto` | 4 | direct |
| `com.serviceforge.data` | `com.serviceforge.model` | 26 | instantiates, direct |
| `com.serviceforge.service` | `com.serviceforge.data` | 25 | DI |
| `com.serviceforge.service` | `com.serviceforge.dto` | 44 | direct, instantiates |
| `com.serviceforge.service` | `com.serviceforge.model` | 76 | direct, instantiates |
| `frontend/src/app/dashboard` | `frontend/src/app/parts-reservation` | 1 | template |
| `frontend/src/app/dashboard` | `frontend/src/app/technician-calendar` | 1 | template |
| `frontend/src/app/services` | `com.serviceforge.controller` | 9 | HTTP |

Reading of the table:

- The layering is clean in one direction: controller -> service -> data -> model, with `dto` used by controller and service. No edge goes from service to controller or from model to anything else. The `data -> dto` edges (4) and `controller -> data` edge (1) are artefacts, not design: the four `data -> dto` edges are AMBIGUOUS lambda getters resolved to the wrong class (`backend/src/main/java/com/serviceforge/data/MockDataStore.java:61`, `backend/src/main/java/com/serviceforge/data/MockDataStore.java:66`, `backend/src/main/java/com/serviceforge/data/MockDataStore.java:75`, `backend/src/main/java/com/serviceforge/data/MockDataStore.java:87`), and the controller -> data edge is an injected field that is never used (`backend/src/main/java/com/serviceforge/controller/DispatchController.java:31`, `backend/src/main/java/com/serviceforge/controller/DispatchController.java:38`).
- High-degree types from the raw file: `ApiError` 26, `InvalidBookingException` 15, `MockDataStore` 6, `Part` 5, `PartService` 5 (and, from `node scripts/re/graph-query.mjs god-nodes`, `Job` 4, `DispatchController` 4, `TechnicianAvailabilityService` 4). `ApiError` is a leaf DTO; its degree measures duplicated error mapping, not domain coupling. `MockDataStore` is the real shared kernel (see `modernization/analyse/context-map.md`).
- `PartService` is the largest class and the only one with state and a lock (`backend/src/main/java/com/serviceforge/service/PartService.java:35-347`).
- The graph has no module-level edges for `mcp-server` (no imports are modelled) and none from the MCP server to the backend. I read them: every tool ends in `callBackend` with a path literal (`mcp-server/src/server.ts:58`, `mcp-server/src/server.ts:77-79`, `mcp-server/src/server.ts:95`, `mcp-server/src/server.ts:114`, `mcp-server/src/server.ts:140-143`, `mcp-server/src/server.ts:170`).

## Edges I would defend as fact

Total edges by kind and confidence, from the raw stats: instantiates 62, DI 49, direct 194, template 10, HTTP 9; EXTRACTED 210, INFERRED 45, AMBIGUOUS 69.

| Edge kind and label | Count | Would I defend it | Why |
|---|---|---|---|
| `instantiates`, EXTRACTED | 62 | yes | a `new` expression at the cited line |
| `direct`, EXTRACTED | 125 (194 direct minus 69 AMBIGUOUS) | yes | a call on a typed receiver or a same-class call |
| `template`, EXTRACTED | 10 | yes | an event or component tag in a cited `.html` file, for example `frontend/src/app/parts-reservation/parts-reservation.component.html:45`, `frontend/src/app/parts-reservation/parts-reservation.component.html:65-66` |
| `DI`, EXTRACTED (constructor-injected fields) | 13 | yes | constructor parameters, for example `backend/src/main/java/com/serviceforge/service/PartService.java:53-57` |
| `DI`, INFERRED (method calls on an injected field) | 36 (49 DI minus 13) | yes, as "INFERRED" | each injected type has one implementation: the only `ReservationCritic` implementation is `DefaultReservationCritic` (`backend/src/main/java/com/serviceforge/service/DefaultReservationCritic.java:14-15`). I read every one of the 36 call sites' receiver types in the source and none was wrong |
| `HTTP`, INFERRED (Angular service to controller) | 9 | yes, as "INFERRED" | I matched each URL and verb by hand: `GET /jobs` (`frontend/src/app/services/job-board.service.ts:21`), `GET /parts`, `POST /parts/{sku}/reservations`, `GET /reservations`, `POST /reservations/{id}/confirm`, `DELETE /reservations/{id}` (`frontend/src/app/services/parts.service.ts:15-31`), `GET /technicians`, `GET /technicians/{id}/jobs`, `POST /jobs` (`frontend/src/app/services/technician.service.ts:16-24`) |
| `direct`, AMBIGUOUS | 69 | no, not as written | each is one of several same-named getters; at most one per site is right (see Unresolved Dispatch Points). I resolved all 26 sites by reading |

Edges I would add (read from source, not in the graph):

| Edge | Label | Evidence |
|---|---|---|
| `PartService#confirm/1` -> `DefaultReservationCritic#review/2` through the interface and Spring injection | INFERRED | `backend/src/main/java/com/serviceforge/service/PartService.java:238`, `backend/src/main/java/com/serviceforge/service/PartService.java:53-57`, `backend/src/main/java/com/serviceforge/service/DefaultReservationCritic.java:23-24` |
| `DefaultReservationCritic#review/2` -> `CriticVerdict#approve/0` and `#reject/1` | EXTRACTED (the graph has the edges but marks the caller unreached) | `backend/src/main/java/com/serviceforge/service/DefaultReservationCritic.java:26`, `backend/src/main/java/com/serviceforge/service/DefaultReservationCritic.java:39` |
| `JobBoardService#listJobs/2` -> `JobBoardService#toRow/1` through `this::toRow` | EXTRACTED | `backend/src/main/java/com/serviceforge/service/JobBoardService.java:28` |
| `PartsReservationComponent` -> `PartsService` (5 methods), `TechnicianCalendarComponent` -> `TechnicianService` (3), `JobBoardComponent` -> `JobBoardService#getJobs` | EXTRACTED (the graph records them only as terminal boundaries) | `frontend/src/app/parts-reservation/parts-reservation.component.ts:30`, `frontend/src/app/parts-reservation/parts-reservation.component.ts:42`, `frontend/src/app/parts-reservation/parts-reservation.component.ts:53`, `frontend/src/app/parts-reservation/parts-reservation.component.ts:61`, `frontend/src/app/parts-reservation/parts-reservation.component.ts:80`, `frontend/src/app/technician-calendar/technician-calendar.component.ts:25`, `frontend/src/app/technician-calendar/technician-calendar.component.ts:43`, `frontend/src/app/technician-calendar/technician-calendar.component.ts:63`, `frontend/src/app/job-board/job-board.component.ts:52` |
| MCP tool -> backend endpoint (6 edges) | EXTRACTED path literal, INFERRED target | `mcp-server/src/server.ts:58`, `mcp-server/src/server.ts:77-79`, `mcp-server/src/server.ts:95`, `mcp-server/src/server.ts:114`, `mcp-server/src/server.ts:140-143`, `mcp-server/src/server.ts:170` |
| `server.ts` -> `CallBudget#begin`, `#succeeded`, `#failed`; `index.ts` -> `new CallBudget` | EXTRACTED | `mcp-server/src/server.ts:21`, `mcp-server/src/server.ts:25`, `mcp-server/src/server.ts:28`, `mcp-server/src/index.ts:17` |

## Terminal Boundaries

Copied from the raw file (control leaves the project). All rows are listed; the count column is call sites.

| Boundary | Call sites | Example |
|---|---|---|
| `library:ResponseEntity.body` | 29 | `backend/src/main/java/com/serviceforge/controller/DispatchController.java:50` |
| `library:ResponseEntity.status` | 29 | `backend/src/main/java/com/serviceforge/controller/DispatchController.java:50` |
| `library:List.stream` | 16 | `backend/src/main/java/com/serviceforge/data/MockDataStore.java:61` |
| `library:List.add` | 14 | `backend/src/main/java/com/serviceforge/data/MockDataStore.java:32` |
| `library:Map.put` | 13 | `backend/src/main/java/com/serviceforge/controller/DispatchController.java:78` |
| `library:List.filter` | 12 | `backend/src/main/java/com/serviceforge/data/MockDataStore.java:61` |
| `library:ResponseEntity.ok` | 11 | `backend/src/main/java/com/serviceforge/controller/DispatchController.java:68` |
| `library:IllegalStateException` | 10 | `backend/src/main/java/com/serviceforge/service/PartService.java:114` |
| `library:this.subscribe` | 9 | `frontend/src/app/job-board/job-board.component.ts:52` |
| `library:IllegalArgumentException` | 8 | `backend/src/main/java/com/serviceforge/service/PartService.java:112` |
| `library:IllegalStateException.getMessage` | 7 | `backend/src/main/java/com/serviceforge/controller/DispatchController.java:137` |
| `library:List.collect` | 7 | `backend/src/main/java/com/serviceforge/data/MockDataStore.java:65` |
| `library:IllegalArgumentException.getMessage` | 6 | `backend/src/main/java/com/serviceforge/controller/DispatchController.java:87` |
| `library:LocalDateTime.withNano` | 6 | `backend/src/main/java/com/serviceforge/data/MockDataStore.java:38` |
| `library:LocalDateTime.withSecond` | 6 | `backend/src/main/java/com/serviceforge/data/MockDataStore.java:38` |
| `library:LocalDateTime.withMinute` | 6 | `backend/src/main/java/com/serviceforge/data/MockDataStore.java:38` |
| `library:LocalDateTime.withHour` | 6 | `backend/src/main/java/com/serviceforge/data/MockDataStore.java:38` |
| `library:LocalDateTime.now` | 6 | `backend/src/main/java/com/serviceforge/data/MockDataStore.java:38` |
| `library:List.findFirst` | 6 | `backend/src/main/java/com/serviceforge/data/MockDataStore.java:61` |
| `library:Optional.orElseThrow` | 6 | `backend/src/main/java/com/serviceforge/service/PartService.java:111` |
| `library:r.equals` | 6 | `backend/src/main/java/com/serviceforge/service/PartService.java:154` |
| `library:Collectors.toList` | 5 | `backend/src/main/java/com/serviceforge/data/MockDataStore.java:67` |
| `library:List.map` | 5 | `backend/src/main/java/com/serviceforge/service/JobBoardService.java:24` |
| `library:Entry.getValue` | 5 | `backend/src/main/java/com/serviceforge/service/PartService.java:197` |
| `library:HttpClient.get` | 5 | `frontend/src/app/services/job-board.service.ts:21` |
| `library:LinkedHashMap` | 3 | `backend/src/main/java/com/serviceforge/controller/DispatchController.java:77` |
| `library:Map.get` | 3 | `backend/src/main/java/com/serviceforge/controller/DispatchController.java:133` |
| `library:Optional.map` | 3 | `backend/src/main/java/com/serviceforge/controller/TechnicianController.java:32` |
| `library:Collections.unmodifiableList` | 3 | `backend/src/main/java/com/serviceforge/data/MockDataStore.java:57` |
| `library:Optional.orElse` | 3 | `backend/src/main/java/com/serviceforge/service/DefaultReservationCritic.java:28` |
| `library:List.sorted` | 3 | `backend/src/main/java/com/serviceforge/service/JobBoardService.java:24` |
| `library:r.isActive` | 3 | `backend/src/main/java/com/serviceforge/service/PartService.java:153` |
| `library:String.length` | 3 | `backend/src/main/java/com/serviceforge/service/PartService.java:284` |
| `library:HttpClient.post` | 3 | `frontend/src/app/services/parts.service.ts:19` |
| `library:String.matches` | 2 | `backend/src/main/java/com/serviceforge/controller/DispatchController.java:49` |
| `library:j.equals` | 2 | `backend/src/main/java/com/serviceforge/data/MockDataStore.java:66` |
| `library:p.equals` | 2 | `backend/src/main/java/com/serviceforge/data/MockDataStore.java:83` |
| `library:List.get` | 2 | `backend/src/main/java/com/serviceforge/dto/ReservationResult.java:49` |
| `library:Comparator.comparing` | 2 | `backend/src/main/java/com/serviceforge/service/JobBoardService.java:27` |
| `library:Map.entrySet` | 2 | `backend/src/main/java/com/serviceforge/service/PartService.java:196` |
| `library:Entry.getQuantity` | 2 | `backend/src/main/java/com/serviceforge/service/PartService.java:198` |
| `library:Entry.getKey` | 2 | `backend/src/main/java/com/serviceforge/service/PartService.java:198` |
| `library:Entry.getName` | 2 | `backend/src/main/java/com/serviceforge/service/PartService.java:200` |
| `library:String.isBlank` | 2 | `backend/src/main/java/com/serviceforge/service/PartService.java:281` |
| `library:Collectors.joining` | 2 | `backend/src/main/java/com/serviceforge/service/PartService.java:317` |
| `library:LocalDateTime.isAfter` | 2 | `backend/src/main/java/com/serviceforge/service/TechnicianAvailabilityService.java:59` |
| `library:LocalDateTime.isBefore` | 2 | `backend/src/main/java/com/serviceforge/service/TechnicianAvailabilityService.java:104` |
| `library:LocalDateTime.plus` | 2 | `backend/src/main/java/com/serviceforge/service/TechnicianAvailabilityService.java:104` |
| `library:params.set` | 2 | `frontend/src/app/services/job-board.service.ts:16` |
| `library:this.get` | 2 | `mcp-server/src/budget.ts:42` |
| `library:SpringApplication.run` | 1 | `backend/src/main/java/com/serviceforge/ServiceForgeApplication.java:13` |
| `library:WebMvcConfigurer` | 1 | `backend/src/main/java/com/serviceforge/ServiceForgeApplication.java:18` |
| `library:registry.allowedMethods` | 1 | `backend/src/main/java/com/serviceforge/ServiceForgeApplication.java:21` |
| `library:registry.allowedOrigins` | 1 | `backend/src/main/java/com/serviceforge/ServiceForgeApplication.java:21` |
| `library:registry.addMapping` | 1 | `backend/src/main/java/com/serviceforge/ServiceForgeApplication.java:21` |
| `library:LocalDate.parse` | 1 | `backend/src/main/java/com/serviceforge/controller/DispatchController.java:53` |
| `library:JobStatus.valueOf (inherited or generated)` | 1 | `backend/src/main/java/com/serviceforge/controller/DispatchController.java:62` |
| `library:LocalDateTime.parse` | 1 | `backend/src/main/java/com/serviceforge/controller/DispatchController.java:76` |
| `library:Integer.parseInt` | 1 | `backend/src/main/java/com/serviceforge/controller/DispatchController.java:110` |
| `library:InvalidBookingException.getMessage (inherited or generated)` | 1 | `backend/src/main/java/com/serviceforge/controller/DispatchController.java:117` |
| `library:.longValue` | 1 | `backend/src/main/java/com/serviceforge/controller/DispatchController.java:133` |
| `library:.intValue` | 1 | `backend/src/main/java/com/serviceforge/controller/DispatchController.java:134` |
| `library:Long.valueOf` | 1 | `backend/src/main/java/com/serviceforge/controller/DispatchController.java:166` |
| `library:Exception.getMessage` | 1 | `backend/src/main/java/com/serviceforge/controller/ReservationController.java:50` |
| `library:CriticUnavailableException.getMessage (inherited or generated)` | 1 | `backend/src/main/java/com/serviceforge/controller/ReservationController.java:68` |
| `library:Optional.orElseGet` | 1 | `backend/src/main/java/com/serviceforge/controller/TechnicianController.java:32` |
| `library:Optional.isEmpty` | 1 | `backend/src/main/java/com/serviceforge/controller/TechnicianController.java:39` |
| `library:t.equals` | 1 | `backend/src/main/java/com/serviceforge/data/MockDataStore.java:61` |
| `library:AtomicLong.getAndIncrement` | 1 | `backend/src/main/java/com/serviceforge/data/MockDataStore.java:96` |
| `library:List.name` | 1 | `backend/src/main/java/com/serviceforge/dto/ReservationResult.java:49` |
| `library:List.getStatus` | 1 | `backend/src/main/java/com/serviceforge/dto/ReservationResult.java:49` |
| `library:Instant.toString` | 1 | `backend/src/main/java/com/serviceforge/model/PartReservation.java:41` |
| `library:Instant.now` | 1 | `backend/src/main/java/com/serviceforge/model/PartReservation.java:41` |
| `library:job.equals` | 1 | `backend/src/main/java/com/serviceforge/service/JobBoardService.java:25` |
| `library:job.toLocalDate` | 1 | `backend/src/main/java/com/serviceforge/service/JobBoardService.java:25` |
| `library:Comparator.thenComparing` | 1 | `backend/src/main/java/com/serviceforge/service/JobBoardService.java:27` |
| `library:Comparator .thenComparing` (raw name spans two lines) | 1 | `backend/src/main/java/com/serviceforge/service/PartService.java:79` |
| `library:UUID.toString` | 1 | `backend/src/main/java/com/serviceforge/service/PartService.java:126` |
| `library:UUID.randomUUID` | 1 | `backend/src/main/java/com/serviceforge/service/PartService.java:126` |
| `library:List.iterator` | 1 | `backend/src/main/java/com/serviceforge/service/PartService.java:135` |
| `library:Iterator.hasNext` | 1 | `backend/src/main/java/com/serviceforge/service/PartService.java:135` |
| `library:Iterator.next` | 1 | `backend/src/main/java/com/serviceforge/service/PartService.java:136` |
| `library:Long.equals` | 1 | `backend/src/main/java/com/serviceforge/service/PartService.java:137` |
| `library:Iterator.remove` | 1 | `backend/src/main/java/com/serviceforge/service/PartService.java:138` |
| `library:String.equals` | 1 | `backend/src/main/java/com/serviceforge/service/PartService.java:173` |
| `library:Map.values` | 1 | `backend/src/main/java/com/serviceforge/service/PartService.java:190` |
| `library:ArrayList` | 1 | `backend/src/main/java/com/serviceforge/service/PartService.java:209` |
| `library:Entry.getSku` | 1 | `backend/src/main/java/com/serviceforge/service/PartService.java:211` |
| `library:Entry.getId` | 1 | `backend/src/main/java/com/serviceforge/service/PartService.java:212` |
| `library:String.trim` | 1 | `backend/src/main/java/com/serviceforge/service/PartService.java:212` |
| `library:List.addAll` | 1 | `backend/src/main/java/com/serviceforge/service/PartService.java:215` |
| `library:ReservationStatus.isActive (inherited or generated)` | 1 | `backend/src/main/java/com/serviceforge/service/PartService.java:257` |
| `library:List.orElseThrow` | 1 | `backend/src/main/java/com/serviceforge/service/PartService.java:265` |
| `library:List.anyMatch` | 1 | `backend/src/main/java/com/serviceforge/service/PartService.java:270` |
| `library:List.isEmpty` | 1 | `backend/src/main/java/com/serviceforge/service/PartService.java:297` |
| `library:HashSet` | 1 | `backend/src/main/java/com/serviceforge/service/PartService.java:300` |
| `library:Set.add` | 1 | `backend/src/main/java/com/serviceforge/service/PartService.java:308` |
| `library:List.sum` | 1 | `backend/src/main/java/com/serviceforge/service/PartService.java:327` |
| `library:List.mapToInt` | 1 | `backend/src/main/java/com/serviceforge/service/PartService.java:327` |
| `library:Optional.isPresent` | 1 | `backend/src/main/java/com/serviceforge/service/TechnicianAvailabilityService.java:74` |
| `library:Optional.get` | 1 | `backend/src/main/java/com/serviceforge/service/TechnicianAvailabilityService.java:75` |
| `library:List.noneMatch` | 1 | `backend/src/main/java/com/serviceforge/service/TechnicianAvailabilityService.java:97` |
| `library:Duration.ofMinutes` | 1 | `backend/src/main/java/com/serviceforge/service/TechnicianAvailabilityService.java:103` |
| `library:Event.preventDefault` | 1 | `frontend/src/app/how-it-works/how-it-works.component.ts:22` |
| `library:document.scrollIntoView` | 1 | `frontend/src/app/how-it-works/how-it-works.component.ts:23` |
| `library:document.getElementById` | 1 | `frontend/src/app/how-it-works/how-it-works.component.ts:23` |
| `library:Subscription.unsubscribe` | 1 | `frontend/src/app/job-board/job-board.component.ts:48` |
| `library:JobBoardService.getJobs` | 1 | `frontend/src/app/job-board/job-board.component.ts:52` |
| `library:PartsService.getParts` | 1 | `frontend/src/app/parts-reservation/parts-reservation.component.ts:30` |
| `library:PartsService.reserve` | 1 | `frontend/src/app/parts-reservation/parts-reservation.component.ts:42` |
| `library:PartsService.getReservations` | 1 | `frontend/src/app/parts-reservation/parts-reservation.component.ts:53` |
| `library:PartsService.confirm` | 1 | `frontend/src/app/parts-reservation/parts-reservation.component.ts:61` |
| `library:PartsService.release` | 1 | `frontend/src/app/parts-reservation/parts-reservation.component.ts:80` |
| `library:HttpClient.delete` | 1 | `frontend/src/app/services/parts.service.ts:31` |
| `library:TechnicianService.getTechnicians` | 1 | `frontend/src/app/technician-calendar/technician-calendar.component.ts:25` |
| `library:TechnicianService.getJobsForTechnician` | 1 | `frontend/src/app/technician-calendar/technician-calendar.component.ts:43` |
| `library:jobs.sort` | 1 | `frontend/src/app/technician-calendar/technician-calendar.component.ts:45` |
| `library:a.localeCompare` | 1 | `frontend/src/app/technician-calendar/technician-calendar.component.ts:45` |
| `library:TechnicianService.bookJob` | 1 | `frontend/src/app/technician-calendar/technician-calendar.component.ts:63` |
| `library:Math.ceil` | 1 | `mcp-server/src/budget.ts:49` |
| `library:CallBudget.warn (no matching member)` | 1 | `mcp-server/src/budget.ts:51` |
| `library:this.delete` | 1 | `mcp-server/src/budget.ts:57` |
| `library:this.set` | 1 | `mcp-server/src/budget.ts:61` |

Reading: the real boundaries that matter are the HTTP boundary (frontend `HttpClient.get/post/delete`, MCP `fetch`) and the framework boundaries (`ResponseEntity`, `SpringApplication.run`, `WebMvcConfigurer`). Several rows named after project types (`library:PartsService.getParts`, `library:TechnicianService.bookJob`, `library:JobBoardService.getJobs`) are not terminal: they are in-project calls through a constructor parameter property that the parser could not type, which is why the frontend service methods show as unreached in the dead-code candidates. The `library:CallBudget.warn (no matching member)` row is a call to a constructor parameter property (`mcp-server/src/budget.ts:27`, `mcp-server/src/budget.ts:51`). The MCP `fetch` call to the backend (`mcp-server/src/client.ts:43`) is not listed as a boundary at all.

## Unresolved Dispatch Points

Copied from the raw file (26). The last column is my resolution after reading the line; it is INFERRED by reading, not by the tool. Sites with "0 project methods" are JDK `Map.get` calls, not project dispatch.

| Evidence | Call | Why it is unresolved (raw) | My resolution |
|---|---|---|---|
| `backend/src/main/java/com/serviceforge/data/MockDataStore.java:61` | `t.getId/0` | lambda parameter with no declared type; 5 project method(s) share this name and arity | `Technician#getId` (stream over `technicians`) |
| `backend/src/main/java/com/serviceforge/data/MockDataStore.java:66` | `j.getTechnicianId/0` | lambda parameter with no declared type; 2 project method(s) share this name and arity | `Job#getTechnicianId` |
| `backend/src/main/java/com/serviceforge/data/MockDataStore.java:75` | `j.getId/0` | lambda parameter with no declared type; 5 project method(s) share this name and arity | `Job#getId` |
| `backend/src/main/java/com/serviceforge/data/MockDataStore.java:83` | `p.getSku/0` | lambda parameter with no declared type; 2 project method(s) share this name and arity | `Part#getSku` |
| `backend/src/main/java/com/serviceforge/data/MockDataStore.java:87` | `p.getId/0` | lambda parameter with no declared type; 5 project method(s) share this name and arity | `Part#getId` |
| `backend/src/main/java/com/serviceforge/data/MockDataStore.java:87` | `p.getId/0` | lambda parameter with no declared type; 5 project method(s) share this name and arity | `Part#getId` (second occurrence on the same line) |
| `backend/src/main/java/com/serviceforge/service/JobBoardService.java:25` | `job.getStartTime/0` | lambda parameter with no declared type; 3 project method(s) share this name and arity | `Job#getStartTime` |
| `backend/src/main/java/com/serviceforge/service/JobBoardService.java:26` | `job.getStatus/0` | lambda parameter with no declared type; 4 project method(s) share this name and arity | `Job#getStatus` |
| `backend/src/main/java/com/serviceforge/service/JobBoardService.java:34` | `technician.getName/0` | lambda parameter with no declared type; 2 project method(s) share this name and arity | `Technician#getName` |
| `backend/src/main/java/com/serviceforge/service/PartService.java:78` | `m.get/1` | lambda parameter with no declared type; 0 project method(s) share this name and arity | `java.util.Map#get` (JDK) |
| `backend/src/main/java/com/serviceforge/service/PartService.java:80` | `m.get/1` | lambda parameter with no declared type; 0 project method(s) share this name and arity | `java.util.Map#get` (JDK) |
| `backend/src/main/java/com/serviceforge/service/PartService.java:81` | `m.get/1` | lambda parameter with no declared type; 0 project method(s) share this name and arity | `java.util.Map#get` (JDK) |
| `backend/src/main/java/com/serviceforge/service/PartService.java:153` | `r.getStatus/0` | lambda parameter with no declared type; 4 project method(s) share this name and arity | `PartReservation#getStatus` |
| `backend/src/main/java/com/serviceforge/service/PartService.java:154` | `r.getSku/0` | lambda parameter with no declared type; 2 project method(s) share this name and arity | `PartReservation#getSku` |
| `backend/src/main/java/com/serviceforge/service/PartService.java:155` | `r.getJobId/0` | lambda parameter with no declared type; 2 project method(s) share this name and arity | `PartReservation#getJobId` |
| `backend/src/main/java/com/serviceforge/service/PartService.java:265` | `r.getId/0` | lambda parameter with no declared type; 5 project method(s) share this name and arity | `PartReservation#getId` |
| `backend/src/main/java/com/serviceforge/service/PartService.java:270` | `r.getJobId/0` | lambda parameter with no declared type; 2 project method(s) share this name and arity | `PartReservation#getJobId` |
| `backend/src/main/java/com/serviceforge/service/PartService.java:271` | `r.getSku/0` | lambda parameter with no declared type; 2 project method(s) share this name and arity | `PartReservation#getSku` |
| `backend/src/main/java/com/serviceforge/service/PartService.java:271` | `r.getStatus/0` | lambda parameter with no declared type; 4 project method(s) share this name and arity | `PartReservation#getStatus` |
| `backend/src/main/java/com/serviceforge/service/PartService.java:317` | `i.getPartId/0` | lambda parameter with no declared type; 2 project method(s) share this name and arity | `ReserveItemRequest#getPartId` (items is `List<ReserveItemRequest>`, `backend/src/main/java/com/serviceforge/service/PartService.java:315`) |
| `backend/src/main/java/com/serviceforge/service/PartService.java:317` | `i.getQuantity/0` | lambda parameter with no declared type; 2 project method(s) share this name and arity | `ReserveItemRequest#getQuantity` |
| `backend/src/main/java/com/serviceforge/service/PartService.java:328` | `r.getSku/0` | lambda parameter with no declared type; 2 project method(s) share this name and arity | `PartReservation#getSku` |
| `backend/src/main/java/com/serviceforge/service/PartService.java:329` | `r.getStatus/0` | lambda parameter with no declared type; 4 project method(s) share this name and arity | `PartReservation#getStatus` |
| `backend/src/main/java/com/serviceforge/service/PartService.java:330` | `r.getJobId/0` | lambda parameter with no declared type; 2 project method(s) share this name and arity | `PartReservation#getJobId` |
| `backend/src/main/java/com/serviceforge/service/PartService.java:331` | `j.getStatus/0` | lambda parameter with no declared type; 4 project method(s) share this name and arity | `Job#getStatus` (`dataStore.findJob` returns `Optional<Job>`, `backend/src/main/java/com/serviceforge/data/MockDataStore.java:74`) |
| `backend/src/main/java/com/serviceforge/service/TechnicianAvailabilityService.java:98` | `existing.getStatus/0` | lambda parameter with no declared type; 4 project method(s) share this name and arity | `Job#getStatus` |

Beyond the 26 tool-listed points, one dispatch the tool treats as resolved is not: `critic.review(...)` calls an interface (`backend/src/main/java/com/serviceforge/service/PartService.java:238`); the receiver is injected, so the target is `DefaultReservationCritic#review` in production and a lambda stub in tests (`backend/src/test/java/com/serviceforge/controller/Feature2ReservationApiTest.java:467`).

## Confidence summary

| Measure | Value |
|---|---|
| Nodes | 263 (49 types, 185 methods and accessors, 23 TypeScript modules, 6 MCP registrations) |
| Edges | 324 |
| EXTRACTED | 210 |
| INFERRED | 45 |
| AMBIGUOUS | 69 |
| Entry points | 39 |
| Unresolved dispatch points | 26 (3 are JDK `Map.get`, so 23 sites produce the 69 AMBIGUOUS edges) |
| Reached from entry points | 171 of 263 nodes; 68 unreached (13 candidates, 16 test-only, 39 false positives), from `modernization/analyse/dead-code-candidates-raw.md` |

Confidence in the graph as a map of the domain:

- High for backend controller -> service -> data -> model flow and for the nine frontend-to-controller HTTP edges (all nine verified by reading).
- Medium for reachability: after verification 63 of the 68 unreached nodes are reached in production (27 of the 29 `CANDIDATE` and `TEST-ONLY` rows, and 36 of the 39 false-positive rows); the parser misses constructor parameter properties, method references, interface dispatch and framework-invoked methods. Only 5 of the 68 are not reached in production. Details and per-node verdicts are in `modernization/analyse/dead-code-analysis.md`.
- Low for any metric that sums AMBIGUOUS edges (for example per-type fan-in of `Job`, `Part` getters), because each site fans out to every same-named getter. Only 26 sites caused all 69 edges.
- Not modelled: MCP-to-backend calls, MCP module imports, Angular `routerLink` navigation, JSON serialisation by Jackson, Spring `@PostConstruct` and `@Bean` calls.

## Suspected injection

None found in the files read for this document.
