# 04 Components (C4 Level 3)

Status: draft

## Summary

ServiceForge at tag `legacy-frozen-v1` has three containers: the backend, the Angular frontend and the MCP server. This section lists the components of each, their responsibilities and their dependency-injection wiring. Names are taken verbatim from `modernization/analyse/context-map.md` and `modernization/analyse/code-graph.md`.

- **Backend (Java 17, Spring Boot 3.2.5, in-memory):** layered by package (`controller`, `service`, `data`, `model`, `dto`) (`backend/pom.xml:9-10`, `backend/pom.xml:21`). Four controllers, three services plus a critic seam, and one shared store, `MockDataStore`.
- **Frontend (Angular 17):** one `AppModule` declaring six components; three services call the backend over HTTP (`frontend/src/app/app.module.ts:21-41`).
- **MCP server (Node, TypeScript):** six tools registered in `server.ts`, with four guard modules (`scope`, `confirm`, `sanitize`, `budget`) and an HTTP client (`mcp-server/src/server.ts:44-45`).
- The four bounded contexts (Technician scheduling, Parts reservation, Dispatcher job board, Dispatcher MCP gateway) cut across these components; the mapping is in the responsibilities table below (`modernization/analyse/context-map.md`).
- Graph basis: 263 nodes, 324 edges (EXTRACTED 210, INFERRED 45, AMBIGUOUS 69), tier-1 tree-sitter (`node scripts/re/graph-query.mjs stats`).

## 4.1 Backend components

```mermaid
flowchart TD
  subgraph Backend["backend"]
    DC["DispatchController"]
    JC["JobController"]
    RC["ReservationController"]
    TC["TechnicianController"]
    TAS["TechnicianAvailabilityService"]
    PS["PartService"]
    JBS["JobBoardService"]
    CRI["ReservationCritic"]
    DRC["DefaultReservationCritic"]
    MDS["MockDataStore"]
  end
  DC -->|"DI EXTRACTED"| TAS
  DC -->|"DI EXTRACTED"| PS
  DC -->|"DI EXTRACTED"| JBS
  DC -.->|"DI EXTRACTED, unused field"| MDS
  JC -->|"DI EXTRACTED"| TAS
  TC -->|"DI EXTRACTED"| TAS
  RC -->|"DI EXTRACTED"| PS
  TAS -->|"DI EXTRACTED"| MDS
  JBS -->|"DI EXTRACTED"| MDS
  PS -->|"DI EXTRACTED"| MDS
  PS -->|"DI INFERRED"| CRI
  DRC -.->|"implements"| CRI
  DRC -->|"DI EXTRACTED"| MDS
```

| Element | Source | Evidence |
|---|---|---|
| `DispatchController` (jobs, availability, parts, reservations routes) | `backend/src/main/java/com/serviceforge/controller/DispatchController.java:28-29` | `@RestController` class; handlers at `:44`, `:72`, `:93`, `:102`, `:121`, `:130`, `:151`, `:162` |
| `JobController` (`POST /api/jobs`) | `backend/src/main/java/com/serviceforge/controller/JobController.java:15-26` | `@RequestMapping("/api/jobs")`, `@PostMapping` |
| `ReservationController` (job-scoped reserve, confirm, release) | `backend/src/main/java/com/serviceforge/controller/ReservationController.java:22-45` | three `@PostMapping` routes |
| `TechnicianController` (three GET routes) | `backend/src/main/java/com/serviceforge/controller/TechnicianController.java:15-40` | `@RequestMapping("/api/technicians")`, mappings at `:25`, `:30`, `:37` |
| `TechnicianAvailabilityService` | `backend/src/main/java/com/serviceforge/service/TechnicianAvailabilityService.java:20-34` | `@Service`, constructor takes `MockDataStore` |
| `PartService` | `backend/src/main/java/com/serviceforge/service/PartService.java:34-35` | `@Service`; holds reservation list, id counter, lock and idempotency map |
| `JobBoardService` | `backend/src/main/java/com/serviceforge/service/JobBoardService.java:14-19` | `@Service`, constructor takes `MockDataStore` |
| `ReservationCritic` (interface, policy seam) | `backend/src/main/java/com/serviceforge/service/ReservationCritic.java:9` | `public interface ReservationCritic` |
| `DefaultReservationCritic` | `backend/src/main/java/com/serviceforge/service/DefaultReservationCritic.java:14-19` | `@Component`, implements `ReservationCritic`, takes `MockDataStore` |
| `MockDataStore` (shared in-memory store) | `backend/src/main/java/com/serviceforge/data/MockDataStore.java:22-27` | `@Component`; lists `technicians`, `jobs`, `parts` |
| Arrows `DispatchController` to three services (DI, EXTRACTED) | `backend/src/main/java/com/serviceforge/controller/DispatchController.java:35-41` | constructor parameters |
| Arrow `DispatchController` to `MockDataStore` (unused) | `backend/src/main/java/com/serviceforge/controller/DispatchController.java:31`, `backend/src/main/java/com/serviceforge/controller/DispatchController.java:38` | field assigned, never read (`modernization/analyse/context-map.md`, Leaks and gaps) |
| Arrows `JobController` and `TechnicianController` to `TechnicianAvailabilityService` | `backend/src/main/java/com/serviceforge/controller/JobController.java:21`, `backend/src/main/java/com/serviceforge/controller/TechnicianController.java:21` | constructors |
| Arrow `ReservationController` to `PartService` | `backend/src/main/java/com/serviceforge/controller/ReservationController.java:27` | constructor |
| Arrows services to `MockDataStore` | `backend/src/main/java/com/serviceforge/service/TechnicianAvailabilityService.java:34`, `backend/src/main/java/com/serviceforge/service/JobBoardService.java:19`, `backend/src/main/java/com/serviceforge/service/PartService.java:49-57` | constructors |
| Arrow `PartService` to `ReservationCritic` (INFERRED: the only implementation is `DefaultReservationCritic`) | `backend/src/main/java/com/serviceforge/service/PartService.java:53-57`, `backend/src/main/java/com/serviceforge/service/PartService.java:238` | `@Autowired` two-argument constructor; `critic.review` call |
| Arrows `DefaultReservationCritic` implements `ReservationCritic`, uses `MockDataStore` | `backend/src/main/java/com/serviceforge/service/DefaultReservationCritic.java:15`, `backend/src/main/java/com/serviceforge/service/DefaultReservationCritic.java:19` | class declaration, constructor |

Backend DI wiring: constructor injection throughout; no field injection was observed in the classes above. `PartService` has two constructors; the one taking `ReservationCritic` is the `@Autowired` one, and the one-argument constructor creates `DefaultReservationCritic` directly for tests (`backend/src/main/java/com/serviceforge/service/PartService.java:48-57`). Application entry and CORS bean: `backend/src/main/java/com/serviceforge/ServiceForgeApplication.java:10-23`. The seed method is `@PostConstruct` (`backend/src/main/java/com/serviceforge/data/MockDataStore.java:30-31`).

### Support components

| Group | Classes | Source |
|---|---|---|
| `model` | `Job`, `JobStatus`, `Part`, `PartReservation`, `ReservationStatus`, `Technician` | `backend/src/main/java/com/serviceforge/model/Job.java:5`, `backend/src/main/java/com/serviceforge/model/JobStatus.java:3`, `backend/src/main/java/com/serviceforge/model/Part.java:3`, `backend/src/main/java/com/serviceforge/model/PartReservation.java:12`, `backend/src/main/java/com/serviceforge/model/ReservationStatus.java:4`, `backend/src/main/java/com/serviceforge/model/Technician.java:3` |
| `dto` | `ApiError`, `BookJobRequest`, `JobBoardRow`, `ReservationResult`, `ReserveItemRequest`, `ReserveRequest` | `backend/src/main/java/com/serviceforge/dto/ApiError.java:3`, `backend/src/main/java/com/serviceforge/dto/BookJobRequest.java:8`, `backend/src/main/java/com/serviceforge/dto/JobBoardRow.java:7`, `backend/src/main/java/com/serviceforge/dto/ReservationResult.java:8`, `backend/src/main/java/com/serviceforge/dto/ReserveItemRequest.java:3`, `backend/src/main/java/com/serviceforge/dto/ReserveRequest.java:6` |
| service exceptions and verdict | `InvalidBookingException`, `CriticUnavailableException`, `CriticVerdict` | `backend/src/main/java/com/serviceforge/service/InvalidBookingException.java:7`, `backend/src/main/java/com/serviceforge/service/CriticUnavailableException.java:4`, `backend/src/main/java/com/serviceforge/service/CriticVerdict.java:4` |

### Responsibilities and context membership

| Component | Responsibility | Context |
|---|---|---|
| `TechnicianAvailabilityService`, `JobController`, `TechnicianController` | technician lookup, availability, job booking | Technician scheduling |
| `PartService`, `ReservationController`, `DefaultReservationCritic` | stock, reservations, confirm and release under one monitor `lock` | Parts reservation |
| `JobBoardService` | job board rows, read-only | Dispatcher job board |
| `DispatchController` | catch-all: job board, availability, parts and reservation routes | spans three contexts |
| `MockDataStore` | shared kernel, seeded at start-up | shared |

Source for the table: `modernization/analyse/context-map.md` (Contexts and Shared kernel) and the class citations above.

### Backend module dependency edges (from `node scripts/re/graph-query.mjs coupling`)

| From | To | Edges | Kinds |
|---|---|---|---|
| `com.serviceforge.service` | `com.serviceforge.model` | 76 | direct, instantiates |
| `com.serviceforge.service` | `com.serviceforge.dto` | 44 | direct, instantiates |
| `com.serviceforge.controller` | `com.serviceforge.dto` | 30 | instantiates, direct |
| `com.serviceforge.data` | `com.serviceforge.model` | 26 | instantiates, direct |
| `com.serviceforge.service` | `com.serviceforge.data` | 25 | DI |
| `com.serviceforge.controller` | `com.serviceforge.service` | 22 | DI |
| `com.serviceforge.data` | `com.serviceforge.dto` | 4 | direct (AMBIGUOUS lambda getters, an artefact) |
| `com.serviceforge.controller` | `com.serviceforge.data` | 1 | DI (the unused `DispatchController` field) |

Source: `modernization/analyse/code-graph.md` (Modules and coupling).

## 4.2 Frontend components

```mermaid
flowchart TD
  subgraph Frontend["Angular frontend"]
    AM["AppModule"]
    AC["AppComponent"]
    DB["DashboardComponent"]
    TCC["TechnicianCalendarComponent"]
    PRC["PartsReservationComponent"]
    JBC["JobBoardComponent"]
    HIW["HowItWorksComponent"]
    TS["TechnicianService"]
    PTS["PartsService"]
    JBSF["JobBoardService"]
  end
  AM -->|"declares and bootstraps"| AC
  AC -->|"router-outlet, routed INFERRED"| DB
  AC -->|"router-outlet, routed INFERRED"| JBC
  AC -->|"router-outlet, routed INFERRED"| HIW
  DB -->|"template EXTRACTED"| TCC
  DB -->|"template EXTRACTED"| PRC
  TCC -->|"constructor injection EXTRACTED"| TS
  PRC -->|"constructor injection EXTRACTED"| PTS
  JBC -->|"constructor injection EXTRACTED"| JBSF
  TS -->|"HTTP INFERRED"| BE["backend"]
  PTS -->|"HTTP INFERRED"| BE
  JBSF -->|"HTTP INFERRED"| BE
```

| Element | Source | Evidence |
|---|---|---|
| `AppModule` (declarations, `HttpClientModule`, hash router, bootstrap) | `frontend/src/app/app.module.ts:21-41` | `@NgModule` |
| Routes `''` to `DashboardComponent`, `job-board`, `how-it-works` (so `JobBoardComponent` and `HowItWorksComponent` are routed pages) | `frontend/src/app/app.module.ts:14-19` | `routes` constant |
| `AppComponent` (`app-root`) | `frontend/src/app/app.component.ts:3-8` | selector `app-root` |
| `DashboardComponent` (`app-dashboard`, layout) | `frontend/src/app/dashboard/dashboard.component.ts:4-8` | empty class |
| `TechnicianCalendarComponent` | `frontend/src/app/technician-calendar/technician-calendar.component.ts:6-22` | constructor takes `TechnicianService` |
| `PartsReservationComponent` | `frontend/src/app/parts-reservation/parts-reservation.component.ts:5-22` | constructor takes `PartsService` |
| `JobBoardComponent` | `frontend/src/app/job-board/job-board.component.ts:28-41` | constructor takes `JobBoardService` |
| `HowItWorksComponent` (presentation page, calls no API) | `frontend/src/app/how-it-works/how-it-works.component.ts:3-9` | `modernization/analyse/context-map.md` non-context pieces |
| `TechnicianService` | `frontend/src/app/services/technician.service.ts:8-13` | `@Injectable({ providedIn: 'root' })` |
| `PartsService` | `frontend/src/app/services/parts.service.ts:7-12` | `@Injectable({ providedIn: 'root' })` |
| `JobBoardService` (frontend; same simple name as the backend class) | `frontend/src/app/services/job-board.service.ts:7-11` | `@Injectable({ providedIn: 'root' })` |
| Arrows `AppComponent` to `DashboardComponent`, `JobBoardComponent`, `HowItWorksComponent` (routing, INFERRED; no `<app-dashboard>` tag in the shell template) | `frontend/src/app/app.component.html:25`, `frontend/src/app/app.module.ts:14-19` | `<router-outlet>` plus route table |
| Arrows `DashboardComponent` to the two feature components | `frontend/src/app/dashboard/dashboard.component.html:10`, `frontend/src/app/dashboard/dashboard.component.html:21` | template tags (graph: 2 template edges) |
| Component to service injection arrows | `frontend/src/app/technician-calendar/technician-calendar.component.ts:22`, `frontend/src/app/parts-reservation/parts-reservation.component.ts:22`, `frontend/src/app/job-board/job-board.component.ts:41` | constructors |
| Service to backend HTTP arrows (9 edges, INFERRED, each URL read by hand) | `frontend/src/app/services/parts.service.ts:14-32`, `frontend/src/app/services/technician.service.ts:15-25`, `frontend/src/app/services/job-board.service.ts:13-22` | `modernization/analyse/code-graph.md`, "HTTP, INFERRED" row |
| `backend` box (container, see section 03) | `backend/src/main/java/com/serviceforge/ServiceForgeApplication.java:10-13` | application class |

Frontend notes: the frontend `JobBoardService` and the backend `JobBoardService` share a simple name; qualify them by container elsewhere. The model interfaces live under `frontend/src/app/models/`; the `Part` and `PartReservation` interfaces omit fields the backend sends (`frontend/src/app/models/part.model.ts:1-14`).

## 4.3 MCP server components

```mermaid
flowchart TD
  subgraph Mcp["MCP server"]
    IDX["index.ts"]
    SRV["server.ts"]
    SCP["scope.ts"]
    CNF["confirm.ts"]
    SAN["sanitize.ts"]
    BUD["CallBudget"]
    CLI["client.ts"]
  end
  IDX -->|"EXTRACTED"| SRV
  IDX -->|"EXTRACTED"| SCP
  IDX -->|"EXTRACTED"| BUD
  SRV -->|"EXTRACTED"| CNF
  SRV -->|"EXTRACTED"| SAN
  SRV -->|"EXTRACTED"| BUD
  SRV -->|"EXTRACTED"| CLI
  CLI -->|"HTTP, INFERRED target"| BE["backend"]
```

| Element | Source | Evidence |
|---|---|---|
| `index.ts` (stdio entry, reads `SERVICEFORGE_SCOPE` and `MAX_CALLS`) | `mcp-server/src/index.ts:1-18` | `StdioServerTransport`, `createServer(scope, new CallBudget(maxCalls))` |
| `server.ts` (`createServer`, six tools: `get_jobs`, `get_technician_availability`, `get_part_stock`, `list_reservations`, `reserve_part`, `release_part`) | `mcp-server/src/server.ts:44-45`, `mcp-server/src/server.ts:49`, `mcp-server/src/server.ts:61`, `mcp-server/src/server.ts:83`, `mcp-server/src/server.ts:98`, `mcp-server/src/server.ts:119`, `mcp-server/src/server.ts:148` | `server.registerTool` calls (entry points in `modernization/analyse/code-graph.md`) |
| `scope.ts` (`parseScope`, `WRITE_TOOLS` = `reserve_part`, `release_part`) | `mcp-server/src/scope.ts:5-14` | `read` default, `dispatch` allows writes |
| `confirm.ts` (`requireConfirmation`) | `mcp-server/src/confirm.ts:10-13` | returns "Confirmation needed" unless `confirmed === true` |
| `sanitize.ts` (data header, injection mark, redaction) | `mcp-server/src/sanitize.ts:10`, `mcp-server/src/sanitize.ts:30-31`, `mcp-server/src/sanitize.ts:34-60` | `looksLikeInjection`, `redact`, `cleanValue`, `cleanError` |
| `CallBudget` (`budget.ts`; per-process call cap and repeat-failure counter) | `mcp-server/src/budget.ts:8-9`, `mcp-server/src/budget.ts:20-30` | `DEFAULT_MAX_CALLS = 100`, `MAX_REPEAT_FAILURES = 3` |
| `client.ts` (`callBackend`, `mapHttpError`, `BASE_URL`) | `mcp-server/src/client.ts:4`, `mcp-server/src/client.ts:21`, `mcp-server/src/client.ts:36-60` | `fetch` to `${BASE_URL}${path}` |
| Arrows from `index.ts` | `mcp-server/src/index.ts:2-4`, `mcp-server/src/index.ts:17` | imports and `new CallBudget` |
| Arrows from `server.ts` to `CallBudget` and `client.ts` | `mcp-server/src/server.ts:21`, `mcp-server/src/server.ts:25`, `mcp-server/src/server.ts:28`, `mcp-server/src/server.ts:58` | budget calls and `callBackend` (`modernization/analyse/code-graph.md`, "Edges I would add") |
| Arrows from `server.ts` to `confirm.ts` and `sanitize.ts` | `mcp-server/src/server.ts:5-7`, `mcp-server/src/server.ts:11-14`, `mcp-server/src/server.ts:137-138` | imports of `confirm.js` and `sanitize.js`; `ok` uses `cleanValue`, reserve gate calls `requireConfirmation` |
| Arrow `client.ts` to backend (HTTP) | `mcp-server/src/server.ts:58`, `mcp-server/src/server.ts:77-79`, `mcp-server/src/server.ts:95`, `mcp-server/src/server.ts:114`, `mcp-server/src/server.ts:140-143`, `mcp-server/src/server.ts:170` | six tool-to-endpoint edges |
| `backend` box | `backend/src/main/java/com/serviceforge/ServiceForgeApplication.java:10-13` | application class |

The graph models no MCP module imports and no MCP-to-backend calls; those arrows come from reading source (`modernization/analyse/code-graph.md`, Modules and coupling).

## 4.4 Build, lint and test commands that exist

| Container | Command | Source |
|---|---|---|
| backend | build plugin `spring-boot-maven-plugin` (the Spring Boot Maven plugin supports `spring-boot:run`; the command itself is not stated in the repo, NEEDS-EVIDENCE); port `server.port=8080`; test dependency `spring-boot-starter-test` | `backend/pom.xml:40-46`, `backend/pom.xml:34-38`, `backend/src/main/resources/application.properties:2` |
| Angular frontend | `npm start` (`ng serve`), `npm run build` (`ng build`), `npm test` (`ng test --watch=false`); `npm install` first | `frontend/package.json:5-7` |
| MCP server | `npm run build` (`tsc`), `npm start` (`node dist/index.js`), `npm test` (build, then `node --test` on five compiled test files) | `mcp-server/package.json:8-10` |

Not found in source code: a lint command or linter dependency in any container (searched `lint` in `frontend/package.json`, `mcp-server/package.json`, `backend/pom.xml`).

Test files present: backend tests under `backend/src/test/java/com/serviceforge/controller` and `backend/src/test/java/com/serviceforge/service`; frontend specs `frontend/src/app/job-board/job-board.component.spec.ts` and `frontend/src/app/services/job-board.service.spec.ts`; MCP tests `budget.test.ts`, `client.test.ts`, `confirm.test.ts`, `sanitize.test.ts`, `scope.test.ts` under `mcp-server/src/`. Pass or fail status was not run for this section (NEEDS-EVIDENCE).

## Traceability

| Item | Source | Evidence |
|---|---|---|
| Component names and context membership | `modernization/analyse/context-map.md` | Contexts table |
| Graph size, entry points, edge confidence | `modernization/analyse/code-graph.md` | Evidence tier, Entry points, Confidence summary |
| Backend DI | constructors cited in 4.1 | 4.1 table |
| Frontend DI and routes | `frontend/src/app/app.module.ts:13-41` | 4.2 table |
| MCP tools and guards | `mcp-server/src/server.ts:44-170` | 4.3 table |
| Commands | `backend/pom.xml:40-46`, `frontend/package.json:5-7`, `mcp-server/package.json:8-10` | 4.4 |

## Open questions

- NEEDS-EVIDENCE: whether the backend, frontend and MCP test suites pass today (not run in this section).
- Not found in source code: a `@ControllerAdvice` (searched `ControllerAdvice` in `backend/src`, per `modernization/analyse/context-map.md`); error mapping is per controller.
- `DispatchController` serves routes of three contexts and holds an unused `MockDataStore` field (`backend/src/main/java/com/serviceforge/controller/DispatchController.java:31`, `backend/src/main/java/com/serviceforge/controller/DispatchController.java:38`).
