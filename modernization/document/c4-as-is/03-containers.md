# 03 Containers (C4 Level 2)

Status: draft

## Summary

The subject at tag `legacy-frozen-v1` is three independently built and run units in one repository, with no shared build (`modernization/scan/technology-context.md`, "Repository shape"):

| Container | Technology | Owned data | Listens on |
|---|---|---|---|
| backend | Java 17, Spring Boot 3.2.5, Maven (`backend/pom.xml:7-12`, `backend/pom.xml:21`) | `MockDataStore` lists (`technicians`, `jobs`, `parts`) and the reservation list inside `PartService` (`backend/src/main/java/com/serviceforge/data/MockDataStore.java:25-27`, `backend/src/main/java/com/serviceforge/service/PartService.java:39`) | port 8080 (`backend/src/main/resources/application.properties:2`) |
| Angular frontend | Angular 17.3.x, NgModule style, hash routing (`frontend/package.json:11-21`, `frontend/src/app/app.module.ts:36`) | none; holds only per-component view state | served by `ng serve` (`frontend/package.json:5`); port not set in the subject (see Open questions) |
| MCP server | Node ES-module TypeScript, MCP SDK 1.32.2, zod 3.25.76 (`mcp-server/package.json:5`, `mcp-server/package.json:13-14`) | none shared; a process-local `CallBudget` (`mcp-server/src/index.ts:17`) | stdio, no network port (`mcp-server/src/index.ts:17`) |

All traffic between containers is client to server and one-directional. The backend calls neither the Angular frontend nor the MCP server (`modernization/analyse/context-map.md`, "Direction note"). The Angular frontend and the MCP server are both customers of the backend's 15-route REST API with no translation layer. The backend has no database, no external service and no authentication (`modernization/analyse/context-map.md`, Verification of the four Phase 1 leads, lead 1).

Bounded contexts (names from `modernization/analyse/context-map.md`) map onto containers as follows: Technician scheduling, Parts reservation and Dispatcher job board are served by the backend and surfaced by the Angular frontend; Dispatcher MCP gateway is the MCP server process itself and has no backend module and no frontend part.

## Container diagram

```mermaid
flowchart LR
  dispatcher(["Dispatcher (browser user)"])
  host(["MCP host / AI model client"])
  subgraph subject["ServiceForge (subject at legacy-frozen-v1)"]
    fe["Angular frontend<br/>Angular 17.3, TypeScript 5.4"]
    mcp["MCP server<br/>Node, TypeScript, MCP SDK 1.32.2<br/>Dispatcher MCP gateway"]
    be["backend<br/>Java 17, Spring Boot 3.2.5<br/>REST API, 15 routes"]
    store[("MockDataStore<br/>in-memory technicians, jobs, parts")]
    ledger[("PartService reservation list<br/>in-memory, one lock")]
  end
  dispatcher -->|"uses, browser"| fe
  fe -->|"HTTP JSON, INFERRED, 9 edges, :8080/api"| be
  host -->|"MCP over stdio, 6 tools"| mcp
  mcp -->|"HTTP JSON via fetch, EXTRACTED path literal, INFERRED target"| be
  be -->|"in-process, DI"| store
  be -->|"in-process, DI"| ledger
```

### Traceability: container diagram

| Element | Source | Evidence |
|---|---|---|
| Dispatcher (browser user) | `frontend/src/main.ts:1` | Angular bootstrap entry; the person is an actor, not code |
| MCP host / AI model client | `mcp-server/src/index.ts:17` | `StdioServerTransport` connected; which hosts are used is NEEDS-EVIDENCE |
| Angular frontend | `frontend/src/app/app.module.ts:21-41` | NgModule declares six components and bootstraps `AppComponent` |
| MCP server (Dispatcher MCP gateway) | `mcp-server/src/server.ts:44-45` | `createServer` builds `McpServer` named `serviceforge-dispatch`; context in `modernization/analyse/bounded-contexts/dispatcher-mcp-gateway.md` |
| backend | `backend/src/main/java/com/serviceforge/ServiceForgeApplication.java:12-14` | `SpringApplication.run` |
| REST API, 15 routes | `backend/src/main/java/com/serviceforge/controller/DispatchController.java:44-175`, `backend/src/main/java/com/serviceforge/controller/ReservationController.java:31-45` | route table in `modernization/analyse/code-graph.md`, "Entry points" |
| MockDataStore | `backend/src/main/java/com/serviceforge/data/MockDataStore.java:25-27` | three `ArrayList` fields seeded by `@PostConstruct` at line 30 |
| PartService reservation list | `backend/src/main/java/com/serviceforge/service/PartService.java:39-41` | `reservations` list and `lock` object |
| Edge Angular frontend to backend | `frontend/src/app/services/parts.service.ts:10-31`, `frontend/src/app/services/technician.service.ts:15-25`, `frontend/src/app/services/job-board.service.ts:13-22`, `frontend/src/environments/environment.ts:3` | nine HTTP edges, INFERRED by the graph, each URL and verb matched by hand in `modernization/analyse/code-graph.md` |
| Edge MCP server to backend | `mcp-server/src/client.ts:43`, `mcp-server/src/client.ts:4`, `mcp-server/src/server.ts:58`, `mcp-server/src/server.ts:77-79`, `mcp-server/src/server.ts:95`, `mcp-server/src/server.ts:114`, `mcp-server/src/server.ts:140-143`, `mcp-server/src/server.ts:170` | `callBackend` uses `fetch`; six tools each end in a path literal (EXTRACTED), target controller INFERRED |
| Edge MCP host to MCP server (6 tools) | `mcp-server/src/index.ts:17`, `mcp-server/src/server.ts:49`, `mcp-server/src/server.ts:61`, `mcp-server/src/server.ts:83`, `mcp-server/src/server.ts:98`, `mcp-server/src/server.ts:119`, `mcp-server/src/server.ts:148` | stdio transport and six tool registrations |
| Edge backend to MockDataStore | `backend/src/main/java/com/serviceforge/service/PartService.java:49-57`, `backend/src/main/java/com/serviceforge/service/TechnicianAvailabilityService.java:34`, `backend/src/main/java/com/serviceforge/service/JobBoardService.java:19` | constructor-injected (DI, EXTRACTED) |
| Edge backend to PartService reservation list | `backend/src/main/java/com/serviceforge/service/PartService.java:39-41` | field inside the service |
| Edge Dispatcher to Angular frontend | `frontend/src/app/app.module.ts:36` | hash-routed single page application; browser use is a runtime fact not stated in code (see Open questions) |

## Container responsibilities

### backend

- Layering is package-by-layer under `backend/src/main/java/com/serviceforge/`: `controller`, `service`, `data`, `dto`, `model`; module edges run controller to service to data to model, with `dto` used by controller and service (`modernization/analyse/code-graph.md`, "Modules and coupling").
- Four controllers expose 15 routes: `TechnicianController` (3), `JobController` (1), `DispatchController` (8), `ReservationController` (3) (`backend/src/main/java/com/serviceforge/controller/TechnicianController.java:25`, `backend/src/main/java/com/serviceforge/controller/JobController.java:25`, `backend/src/main/java/com/serviceforge/controller/DispatchController.java:44`, `backend/src/main/java/com/serviceforge/controller/ReservationController.java:31`).
- Cross-origin access is configured in code for `/api/**`, origin `http://localhost:4200`, methods GET, POST, PUT, DELETE, OPTIONS (`backend/src/main/java/com/serviceforge/ServiceForgeApplication.java:21-23`). The property `serviceforge.cors.allowed-origin` exists (`backend/src/main/resources/application.properties:5`) but is never read (`modernization/analyse/context-map.md`, lead 2, CONFIRMED). No `PUT` route exists.
- State resets on restart: data is seeded at start-up and held in memory (`backend/src/main/java/com/serviceforge/data/MockDataStore.java:18-21`, `backend/src/main/java/com/serviceforge/data/MockDataStore.java:30`).
- Not found in source code: a database dependency (searched `jdbc`, `jpa`, `hibernate`, `datasource` in `backend/pom.xml` and `backend/src/main`; `modernization/scan/technology-context.md`, "Detection status").

### Angular frontend

- Routes: `''` to `DashboardComponent`, `job-board` to `JobBoardComponent`, `how-it-works` to `HowItWorksComponent`, anything else redirects to `''` (`frontend/src/app/app.module.ts:14-19`). Hash routing is on (`frontend/src/app/app.module.ts:36`).
- `DashboardComponent` hosts `TechnicianCalendarComponent` and `PartsReservationComponent` (`frontend/src/app/dashboard/dashboard.component.html:10`, `frontend/src/app/dashboard/dashboard.component.html:21`). `HowItWorksComponent` calls no API (`frontend/src/app/how-it-works/how-it-works.component.ts:3`).
- The API base URL is a build-time constant `http://localhost:8080/api` (`frontend/src/environments/environment.ts:3`); `ng build` and `ng test --watch=false` are the manifest scripts (`frontend/package.json:6-7`). Not found in source code: a second environment file (listed `frontend/src/environments`, one file `environment.ts`).
- It uses four of the six write routes: `POST /api/jobs` (`frontend/src/app/services/technician.service.ts:23-25`), the sku reservation route, confirm and the `DELETE` release route. It does not use the job-route reserve or the `POST .../release` route (`frontend/src/app/services/parts.service.ts:19`, `frontend/src/app/services/parts.service.ts:27`, `frontend/src/app/services/parts.service.ts:31`).

### MCP server

- Process entry reads two environment variables, `SERVICEFORGE_SCOPE` (default `read`) and `MAX_CALLS` (default 100), then serves over stdio (`mcp-server/src/index.ts:10-11`, `mcp-server/src/scope.ts:10-15`, `mcp-server/src/budget.ts:8`, `mcp-server/src/budget.ts:11-18`).
- Backend address is `SERVICEFORGE_BASE_URL`, default `http://localhost:8080`, with a 5000 ms timeout per call (`mcp-server/src/client.ts:4-5`).
- Tools: `get_jobs`, `get_technician_availability`, `get_part_stock`, `list_reservations` (read) and `reserve_part`, `release_part` (write, registered only in `dispatch` scope) (`mcp-server/src/server.ts:40-43`, `mcp-server/src/scope.ts:3-7`).
- Every result passes through sanitisation before reaching the model (`mcp-server/src/server.ts:11-14`).
- Build and test: `tsc` to `dist/`, then `node --test` over five compiled test files (`mcp-server/package.json:8-10`).

## Inter-container protocols

| From | To | Protocol | Contract | Evidence |
|---|---|---|---|---|
| Angular frontend | backend | HTTP/JSON, GET, POST, DELETE, 9 call sites, browser CORS | `ApiError` body on error; the frontend reads `err.error.message` | `frontend/src/app/technician-calendar/technician-calendar.component.ts:71`, `frontend/src/app/services/parts.service.ts:14-32` |
| MCP server | backend | HTTP/JSON via `fetch`, GET, POST, DELETE; status 400, 404, 409 mapped to messages | `ApiError` `message` field | `mcp-server/src/client.ts:21-33`, `mcp-server/src/client.ts:35-48` |
| MCP host | MCP server | MCP over stdio | six tools | `mcp-server/src/index.ts:17` |

Not found in source code: any message queue, WebSocket, server-sent event, scheduler or outbound HTTP client in the backend (searched `WebSocket|EventSource|@Scheduled|RestTemplate|WebClient|HttpURLConnection|amqp|kafka` in `backend/src`, `frontend/src`, `mcp-server/src`: no match).

## Deployment and runtime facts

- The subject manifests confirm `ng serve` for the frontend (`frontend/package.json:5`) and `node dist/index.js` for the MCP server (`mcp-server/package.json:9`); the backend is a Spring Boot Maven project with the Spring Boot plugin (`backend/pom.xml:40-46`).
- Not found in source code: Dockerfile, docker-compose, Kubernetes manifests, CI workflow, infrastructure-as-code inside `backend/`, `frontend/`, `mcp-server/` (`modernization/scan/technology-context.md`, "Repository shape"). There is therefore no deployment topology to document. A `.github/` folder at the repository root belongs to the factory, outside the subject.
- No inbound authentication on any container: no `spring-security` in `backend/pom.xml:24-38`; scope and call-budget control exist only inside the MCP server process (`modernization/analyse/context-map.md`, lead 1).

## Container-level risks carried forward

- Shared kernel: `MockDataStore` is the single shared store and the highest-fan-in domain class (6 inbound edges) (`modernization/analyse/context-map.md`, "Shared kernel").
- Locking gap: the reservation lock reads `jobs`, while `bookJob` appends to `jobs` without a lock (`backend/src/main/java/com/serviceforge/service/PartService.java:330-331`, `backend/src/main/java/com/serviceforge/data/MockDataStore.java:90-93`). Behaviour under concurrency was not run (NEEDS-EVIDENCE).
- Both stores are per-process memory (`backend/src/main/java/com/serviceforge/data/MockDataStore.java:18-21`, `backend/src/main/java/com/serviceforge/service/PartService.java:39-41`), so state is lost on restart and is not shared between instances.

## Traceability

| Claim | Source | Evidence |
|---|---|---|
| Three separate containers, no shared build | `modernization/scan/technology-context.md` | "Repository shape" section |
| backend is Java 17 on Spring Boot 3.2.5 | `backend/pom.xml:7-12`, `backend/pom.xml:21` | parent version and `java.version` |
| backend port 8080 | `backend/src/main/resources/application.properties:2` | `server.port=8080` |
| Angular 17.3.x | `frontend/package.json:11-21` | `^17.3.0` ranges; resolved 17.3.12 per `modernization/scan/technology-context.md` |
| MCP SDK and zod exact pins | `mcp-server/package.json:13-14` | `1.32.2`, `3.25.76` |
| Four controllers, 15 routes | `modernization/analyse/code-graph.md` | "HTTP routes (15)" table |
| CORS hard-coded, property unused | `backend/src/main/java/com/serviceforge/ServiceForgeApplication.java:21-23`, `backend/src/main/resources/application.properties:4-5` | origin literal and unused property |
| Frontend base URL | `frontend/src/environments/environment.ts:3` | `apiBaseUrl` |
| Frontend routes and hash routing | `frontend/src/app/app.module.ts:14-19`, `frontend/src/app/app.module.ts:36` | route table and `useHash` |
| MCP env vars and defaults | `mcp-server/src/index.ts:10-11`, `mcp-server/src/client.ts:4`, `mcp-server/src/budget.ts:8` | `parseScope`, `parseMaxCalls`, `BASE_URL`, `DEFAULT_MAX_CALLS` |
| Write tools only in dispatch scope | `mcp-server/src/server.ts:40-43`, `mcp-server/src/scope.ts:3-7` | scope comment and `WRITE_TOOLS` |
| No inbound auth | `backend/pom.xml:24-38`, `modernization/analyse/context-map.md` | dependency list has no security starter; lead 1 CONFIRMED |
| No deployment artefacts | `modernization/scan/technology-context.md` | "Repository shape", Not found in source code with searches |
| Cross-boundary locking gap | `backend/src/main/java/com/serviceforge/service/PartService.java:330-331`, `backend/src/main/java/com/serviceforge/data/MockDataStore.java:90-93` | read of `jobs` under lock vs unlocked append |
| Graph coverage of HTTP edges | `modernization/analyse/code-graph-raw.md` | 9 HTTP edges, INFERRED; MCP-to-backend calls are not graph edges, read by hand |

## Open questions

1. NEEDS-EVIDENCE: the port the Angular dev server uses. The subject sets none (`frontend/package.json:5` runs plain `ng serve`); the CORS origin `http://localhost:4200` (`backend/src/main/java/com/serviceforge/ServiceForgeApplication.java:22`) implies the default but this was not run.
2. NEEDS-EVIDENCE: which MCP hosts launch the MCP server and with what scope; the launch configuration is outside the subject.
3. NEEDS-EVIDENCE: runtime behaviour of unsynchronised `bookJob` against the locked reservation methods (read only, not run).
4. NEEDS-EVIDENCE: what body Spring returns when `@Valid` on `BookJobRequest` fails (`backend/src/main/java/com/serviceforge/controller/JobController.java:26`), and so what the frontend and MCP server see (`modernization/analyse/context-map.md`, "Contract mismatch").
