# C4 target state

Status: draft (iteration 1). Rendered from the same model as `target-architecture.md` sections 3 and 4. Names are the canonical names of section 4 and of `adr-log.md`. Classification tags in the tables: Confirmed fact (true of the legacy, cited), Target intention (to-be decision), ASSUMPTION (gap in the inputs). An element with no legacy counterpart is marked `New scope` and argued in one sentence.

## Level 1: System Context

```mermaid
flowchart LR
  dispatcher(["Dispatcher<br/>browser user"])
  host(["MCP host / AI model client"])
  subgraph sf["ServiceForge target system"]
    system["ServiceForge<br/>Backend API, Web Frontend, MCP Server"]
  end
  harness["Parity Harness<br/>test tooling, not runtime"]
  dispatcher -->|"uses, browser over HTTP"| system
  host -->|"calls six tools, MCP over stdio"| system
  harness -.->|"replays one request script, HTTP/JSON"| system
  harness -.->|"replays the same script, HTTP/JSON"| legacy["Legacy ServiceForge<br/>git tag legacy-frozen-v1, read-only"]
```

### Traceability: Level 1

| Target element | Legacy counterpart | Evidence | Classification |
|---|---|---|---|
| Dispatcher | Dispatcher (browser user) | `frontend/src/main.ts:1`; `modernization/document/c4-as-is/03-containers.md`, container diagram | Confirmed fact |
| MCP host / AI model client | MCP host / AI model client | `mcp-server/src/index.ts:17` (stdio transport); which hosts are used is NEEDS-EVIDENCE | Confirmed fact |
| ServiceForge target system | the three legacy containers (backend, Angular frontend, MCP server) | `modernization/scan/technology-context.md`, "Repository shape" | Confirmed fact for the legacy; Target intention for the target |
| Parity Harness | none | New scope: test tooling needed to prove 1:1 against the locked baseline (ADR-014); it is not part of the runtime | Target intention |
| Legacy ServiceForge (tag) | the whole subject at `legacy-frozen-v1` | `modernization/README.md` (frozen checkpoint) | Confirmed fact |
| No external service, database, queue or outbound HTTP | none exists | Not found in source code (searched `WebSocket|EventSource|@Scheduled|RestTemplate|WebClient|HttpURLConnection|amqp|kafka`, `modernization/document/c4-as-is/03-containers.md`) | Confirmed fact |

## Level 2: Containers

```mermaid
flowchart LR
  dispatcher(["Dispatcher"])
  host(["MCP host / AI model client"])
  harness["Parity Harness<br/>Node scripts, test tooling"]
  subgraph sf["ServiceForge target system"]
    wf["Web Frontend<br/>React, TypeScript, Vite<br/>dev server port 4200"]
    mcp["MCP Server<br/>Node, TypeScript, MCP SDK, zod<br/>stdio, six tools"]
    be["Backend API<br/>Java 21, Spring Boot 3.x, Maven<br/>15 REST routes, port 8080"]
    store[("In-Memory Store<br/>MockDataStore lists and PartService ledger<br/>process memory, seeded at start")]
  end
  dispatcher -->|"uses, browser, hash routes"| wf
  wf -->|"HTTP/JSON, GET POST DELETE, http://localhost:8080/api, CORS origin 4200"| be
  host -->|"MCP over stdio, six tools"| mcp
  mcp -->|"HTTP/JSON via fetch, GET POST DELETE, 5000 ms timeout"| be
  be -->|"in-process Java calls, constructor injection"| store
  harness -.->|"HTTP/JSON, replay script"| be
  harness -.->|"MCP over stdio, tool calls"| mcp
```

### Traceability: Level 2

| Target element | Legacy counterpart | Evidence | Classification |
|---|---|---|---|
| Web Frontend (React, TypeScript, Vite) | Angular frontend (Angular 17.3.12, TypeScript 5.4.5) | `frontend/package.json:14`, `frontend/package.json:34`, `modernization/document/c4-as-is/05-tech-stack.md`; replacement is the user's preference (ADR-003) | Confirmed fact for the legacy; Target intention for the technology |
| MCP Server (Node, TypeScript) | MCP server (Node ES modules, SDK 1.32.2, zod 3.25.76) | `mcp-server/package.json:5`, `mcp-server/package.json:13-14`; upgraded dependencies are the user's preference (ADR-004) | Confirmed fact for the legacy; Target intention for the versions |
| Backend API (Java 21, Spring Boot 3.x) | backend (Java 17, Spring Boot 3.2.5) | `backend/pom.xml:7-12`, `backend/pom.xml:21` (ADR-002) | Confirmed fact for the legacy; Target intention |
| In-Memory Store | `MockDataStore` lists plus the `PartService` reservation list | `backend/src/main/java/com/serviceforge/data/MockDataStore.java:25-27`, `backend/src/main/java/com/serviceforge/service/PartService.java:39-43` (ADR-005) | Confirmed fact |
| Edge Web Frontend to Backend API, HTTP/JSON | Angular frontend to backend, nine HTTP edges | `frontend/src/environments/environment.ts:3`; `modernization/analyse/code-graph.md`, "Edges I would defend as fact" | Confirmed fact (edges INFERRED by the graph, matched by hand in E1) |
| Edge MCP Server to Backend API, HTTP/JSON, 5000 ms | MCP server to backend via `fetch` | `mcp-server/src/client.ts:4-5`, `mcp-server/src/client.ts:40-47` | Confirmed fact |
| Edge MCP host to MCP Server, stdio | MCP host to MCP server | `mcp-server/src/index.ts:17` | Confirmed fact |
| Edge Backend API to In-Memory Store, in-process | backend to `MockDataStore` through DI | `backend/src/main/java/com/serviceforge/service/PartService.java:49-57`, `backend/src/main/java/com/serviceforge/service/TechnicianAvailabilityService.java:34` | Confirmed fact |
| CORS origin 4200 and dev server port 4200 | CORS literal `http://localhost:4200` | `backend/src/main/java/com/serviceforge/ServiceForgeApplication.java:21-23` (ADR-009) | Confirmed fact for the literal; Target intention for pinning the port |
| Parity Harness and its two edges | none | New scope: repeatable proof of 1:1 behaviour; no runtime role (ADR-014) | Target intention |
| Dispatcher to Web Frontend | Dispatcher to Angular frontend | `frontend/src/app/app.module.ts:36` (hash routing) | Confirmed fact |

## Level 3: Components

### Backend API

```mermaid
flowchart TB
  subgraph be["Backend API (Java 21, Spring Boot 3.x)"]
    app["ServiceForgeApplication<br/>start-up, CORS configuration"]
    tc["TechnicianController<br/>3 GET routes"]
    jc["JobController<br/>POST /api/jobs"]
    dc["DispatchController<br/>8 routes: jobs, availability, parts, reservations"]
    rc["ReservationController<br/>3 POST routes, 4 exception handlers"]
    tas["TechnicianAvailabilityService<br/>45-minute buffer, booking, availability"]
    jbs["JobBoardService<br/>filter and sort job rows"]
    ps["PartService<br/>ledger lock, idempotency, availability"]
    crit["DefaultReservationCritic<br/>rule check, not an AI model"]
    mds["MockDataStore<br/>technicians, jobs, parts, seed"]
    err["ApiError and InvalidBookingException<br/>one error body shape"]
  end
  tc -->|"DI call"| tas
  jc -->|"DI call"| tas
  dc -->|"DI call"| tas
  dc -->|"DI call"| jbs
  dc -->|"DI call"| ps
  rc -->|"DI call"| ps
  ps -->|"interface call inside the lock"| crit
  tas -->|"DI call"| mds
  jbs -->|"DI call"| mds
  ps -->|"DI call, reads jobs by id"| mds
  crit -->|"DI call, reads job status"| mds
  tc -.->|"builds"| err
  dc -.->|"builds"| err
  rc -.->|"builds"| err
```

### Traceability: Level 3, Backend API

| Target element | Legacy counterpart | Evidence | Classification |
|---|---|---|---|
| ServiceForgeApplication | `ServiceForgeApplication` (main and CORS bean) | `backend/src/main/java/com/serviceforge/ServiceForgeApplication.java:12-27` | Confirmed fact |
| TechnicianController | `TechnicianController` | `backend/src/main/java/com/serviceforge/controller/TechnicianController.java:25-44` | Confirmed fact |
| JobController | `JobController` | `backend/src/main/java/com/serviceforge/controller/JobController.java:25-39` | Confirmed fact |
| DispatchController | `DispatchController` (the catch-all for three contexts; routes may move between controllers only if the harness stays green) | `backend/src/main/java/com/serviceforge/controller/DispatchController.java:44-175` | Confirmed fact |
| ReservationController | `ReservationController` | `backend/src/main/java/com/serviceforge/controller/ReservationController.java:31-69` | Confirmed fact |
| TechnicianAvailabilityService | `TechnicianAvailabilityService` | `backend/src/main/java/com/serviceforge/service/TechnicianAvailabilityService.java:30-106` | Confirmed fact |
| JobBoardService | `JobBoardService` | `backend/src/main/java/com/serviceforge/service/JobBoardService.java:19-37` | Confirmed fact |
| PartService | `PartService` (the only stateful, locked class) | `backend/src/main/java/com/serviceforge/service/PartService.java:35-347` | Confirmed fact |
| DefaultReservationCritic | `DefaultReservationCritic` | `backend/src/main/java/com/serviceforge/service/DefaultReservationCritic.java:10-40` | Confirmed fact |
| MockDataStore | `MockDataStore` (shared kernel) | `backend/src/main/java/com/serviceforge/data/MockDataStore.java:18-97` | Confirmed fact |
| ApiError and InvalidBookingException | `ApiError`, `InvalidBookingException` (graph degrees 26 and 15) | `backend/src/main/java/com/serviceforge/dto/ApiError.java:3-14`, `backend/src/main/java/com/serviceforge/service/InvalidBookingException.java:7-11` | Confirmed fact |
| Test seams `Job#setStatus/1`, `PartService#reserve/3`, one-argument `PartService` constructor | the same members, test-only | `backend/src/main/java/com/serviceforge/model/Job.java:48-50`, `backend/src/main/java/com/serviceforge/service/PartService.java:48-51`, `backend/src/main/java/com/serviceforge/service/PartService.java:93-95` | Confirmed fact for existence; Target intention for keeping them (baseline tests call them) |
| Dead items X1 to X7 | not carried | `modernization/specify/functional-requirements.md`, "Not catalogued" | Confirmed fact for the list; ASSUMPTION A-10 that no baseline test calls them |

### Web Frontend

```mermaid
flowchart TB
  subgraph wf["Web Frontend (React, TypeScript, Vite)"]
    shell["AppShell<br/>header, links, hash routes, redirect"]
    dash["DashboardPage<br/>two sections"]
    cal["TechnicianCalendar<br/>roster, jobs table, booking form"]
    parts["PartsReservation<br/>stock, reserve, reservations, confirm, release"]
    board["JobBoardPage<br/>filters, table, response check"]
    guide["HowItWorksPage<br/>static guide, no API"]
    api["ApiClient<br/>all HTTP calls, base http://localhost:8080/api"]
  end
  shell -->|"route"| dash
  shell -->|"route"| board
  shell -->|"route"| guide
  dash -->|"renders"| cal
  dash -->|"renders"| parts
  cal -->|"function call"| api
  parts -->|"function call"| api
  board -->|"function call, abortable"| api
```

### Traceability: Level 3, Web Frontend

| Target element | Legacy counterpart | Evidence | Classification |
|---|---|---|---|
| AppShell | `AppComponent` and `AppModule` routing | `frontend/src/app/app.component.html:1-23`, `frontend/src/app/app.module.ts:14-19`, `frontend/src/app/app.module.ts:36` | Confirmed fact |
| DashboardPage | `DashboardComponent` | `frontend/src/app/dashboard/dashboard.component.html:1-23` | Confirmed fact |
| TechnicianCalendar | `TechnicianCalendarComponent` | `frontend/src/app/technician-calendar/technician-calendar.component.ts:11-72` | Confirmed fact |
| PartsReservation | `PartsReservationComponent` | `frontend/src/app/parts-reservation/parts-reservation.component.ts:10-96` | Confirmed fact |
| JobBoardPage | `JobBoardComponent` | `frontend/src/app/job-board/job-board.component.ts:6-66` | Confirmed fact |
| HowItWorksPage | `HowItWorksComponent` | `frontend/src/app/how-it-works/how-it-works.component.ts:3-25` | Confirmed fact |
| ApiClient | `TechnicianService`, `PartsService`, `JobBoardService` (frontend) | `frontend/src/app/services/technician.service.ts:15-25`, `frontend/src/app/services/parts.service.ts:10-32`, `frontend/src/app/services/job-board.service.ts:13-22` | Confirmed fact for the three services; Target intention for merging them into one module |
| React component tests (Vitest) | the 13 Karma specs, which never ran | `modernization/document/test-baseline/regression-baseline.md`, "Not in the baseline" | New scope: the UI ACs have no locked test, so new tests are written from the ACs (ADR-003) |

### MCP Server

```mermaid
flowchart TB
  subgraph mcp["MCP Server (Node, TypeScript)"]
    idx["index.ts<br/>entry, env settings, stdio"]
    srv["server.ts<br/>six tool registrations, result wrapping"]
    cli["client.ts<br/>callBackend, 5000 ms timeout, error mapping"]
    sco["scope.ts<br/>read or dispatch"]
    con["confirm.ts<br/>confirmed must be true"]
    bud["budget.ts<br/>CallBudget, 100 calls, 3 failures"]
    san["sanitize.ts<br/>redact, flag, cap 300 characters"]
  end
  idx -->|"creates"| srv
  idx -->|"parses settings"| sco
  idx -->|"creates"| bud
  srv -->|"checks"| sco
  srv -->|"checks"| con
  srv -->|"counts calls"| bud
  srv -->|"cleans output"| san
  srv -->|"function call"| cli
  cli -->|"HTTP/JSON fetch"| backend["Backend API"]
```

### Traceability: Level 3, MCP Server

| Target element | Legacy counterpart | Evidence | Classification |
|---|---|---|---|
| index.ts | `mcp-server/src/index.ts` | `mcp-server/src/index.ts:1-18` | Confirmed fact |
| server.ts | `mcp-server/src/server.ts` (six tools; the `get_technician_availability` text changes, ADR-011) | `mcp-server/src/server.ts:44-183` | Confirmed fact for the legacy; Target intention for the one text change |
| client.ts | `mcp-server/src/client.ts` | `mcp-server/src/client.ts:4-66` | Confirmed fact |
| scope.ts | `mcp-server/src/scope.ts` | `mcp-server/src/scope.ts:3-15` | Confirmed fact |
| confirm.ts | `mcp-server/src/confirm.ts` | `mcp-server/src/confirm.ts:7-26` | Confirmed fact |
| budget.ts | `mcp-server/src/budget.ts` (the unused getter `callsUsed`, X1, is not carried) | `mcp-server/src/budget.ts:8-62` | Confirmed fact; ASSUMPTION A-10 for dropping X1 |
| sanitize.ts | `mcp-server/src/sanitize.ts` | `mcp-server/src/sanitize.ts:7-63` | Confirmed fact |
| Backend API (target of `client.ts`) | backend | `mcp-server/src/client.ts:4` | Confirmed fact |

### Parity Harness and In-Memory Store

The `Parity Harness` is a script set with no internal structure designed yet (ADR-014; paths are a placeholder, section 4.4). The `In-Memory Store` is the pair of `MockDataStore` and the `PartService` ledger shown above; it has no further components.

| Target element | Legacy counterpart | Evidence | Classification |
|---|---|---|---|
| Parity Harness | none | New scope: repeatable parity proof against the locked baseline; test tooling only | Target intention |
| In-Memory Store | `MockDataStore` and the `PartService` reservation list and remembered-request map | `backend/src/main/java/com/serviceforge/data/MockDataStore.java:25-27`, `backend/src/main/java/com/serviceforge/service/PartService.java:39-43` | Confirmed fact |
