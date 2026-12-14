# 02 System context (C4 level 1)

Status: draft

Evidence tier: tier-1 (`modernization/analyse/code-graph-raw.md`, tree-sitter AST). Subject: `backend/`, `frontend/`, `mcp-server/` at tag `legacy-frozen-v1`. Names follow `modernization/analyse/context-map.md`.

## Summary

ServiceForge is drawn as one system made of three deployable units (`backend`, `frontend`, `mcp-server`). The units appear here only to mark the system boundary; their internals belong to sections 03 and 04. Two kinds of caller reach it: a dispatcher who uses the Angular screens, and an AI model host that talks to `mcp-server` over stdio. The code calls no external system other than its own backend. It has no database, no outbound third-party HTTP call and no authentication.

## Actors

| Actor | How it reaches the system | Evidence |
|---|---|---|
| Dispatcher (browser user) | Angular screens `TechnicianCalendarComponent`, `JobBoardComponent`, `PartsReservationComponent`, hosted by `DashboardComponent` | `frontend/src/app/dashboard/dashboard.component.html:10`, `frontend/src/app/dashboard/dashboard.component.html:21`, `frontend/src/app/job-board/job-board.component.ts:33` |
| AI model host (MCP client) | stdio transport to `mcp-server`, six tools | `mcp-server/src/index.ts:17`, `mcp-server/src/server.ts:49` |
| Any other HTTP caller | open REST API on port 8080, no caller identity check | `backend/src/main/resources/application.properties:2`, `backend/src/main/java/com/serviceforge/controller/JobController.java:25-26` |

"Dispatcher" is the role the specification and the MCP tool descriptions use (`modernization/specify/functional-requirements.md`, F-4 and F-11; `mcp-server/src/server.ts:54`). The code does not model a role: Not found in source code (searched `spring-security`, `Authorization`, `Principal`, `authenticat`, `@PreAuthorize` in `backend/src`, `backend/pom.xml`, `frontend/src`, `mcp-server/src`; see `modernization/analyse/context-map.md`, verification of lead 1). "Technician" and "customer" are data, not actors that use the system: technicians are seeded records and customers appear only as a `customerName` text field (`backend/src/main/java/com/serviceforge/data/MockDataStore.java:32-34`, `backend/src/main/java/com/serviceforge/model/Job.java:9`).

## System boundary and context diagram

```mermaid
C4Context
    title ServiceForge system context (as-is)
    Person(dispatcher, "Dispatcher", "Browser user of the Angular screens")
    Person_Ext(modelhost, "AI model host", "MCP client over stdio")
    System(serviceforge, "ServiceForge", "backend, frontend, mcp-server; in-memory data")
    Rel(dispatcher, serviceforge, "Uses screens", "HTTP, origin allowed by CORS (ServiceForgeApplication.java:21-23)")
    Rel(modelhost, serviceforge, "Calls six tools", "MCP stdio")
```

| Element | Source | Evidence |
|---|---|---|
| Dispatcher | `frontend/src/app/dashboard/dashboard.component.html:10` | the dashboard hosts the technician calendar and parts screens; the job board is its own component (`frontend/src/app/job-board/job-board.component.ts:33`) |
| AI model host | `mcp-server/src/index.ts:17` | `connect(new StdioServerTransport())`; the host itself is outside the subject, so which process sits at the other end of stdio is NEEDS-EVIDENCE |
| ServiceForge (system) | `backend/src/main/java/com/serviceforge/ServiceForgeApplication.java:12`, `frontend/src/main.ts:1`, `mcp-server/src/index.ts:1` | three entry points of type main in the graph (`modernization/analyse/code-graph.md`, entry points table) |
| Arrow Dispatcher to ServiceForge (HTTP, EXTRACTED) | `frontend/src/environments/environment.ts:3` | `apiBaseUrl: 'http://localhost:8080/api'` |
| Origin allowed by CORS on that arrow (dev-server port itself NEEDS-EVIDENCE, see 03 and 08) | `backend/src/main/java/com/serviceforge/ServiceForgeApplication.java:21-23` | CORS allows `http://localhost:4200` for `/api/**` |
| Arrow AI model host to ServiceForge (MCP stdio, EXTRACTED) | `mcp-server/src/index.ts:17`, `mcp-server/src/server.ts:49`, `mcp-server/src/server.ts:61`, `mcp-server/src/server.ts:83`, `mcp-server/src/server.ts:98`, `mcp-server/src/server.ts:119`, `mcp-server/src/server.ts:148` | six registered tools; write tools only in `dispatch` scope (`mcp-server/src/server.ts:118`) |

## The three units inside the boundary

```mermaid
flowchart LR
    D([Dispatcher]) -->|HTTP JSON| FE[frontend]
    FE -->|"HTTP, 9 edges, INFERRED"| BE[backend]
    M([AI model host]) -->|MCP stdio| MCP[mcp-server]
    MCP -->|"HTTP, read from source"| BE
    BE --- DS[(MockDataStore, in-memory)]
```

| Element | Source | Evidence |
|---|---|---|
| frontend | `frontend/src/app/app.module.ts:41` | Angular `AppModule` (graph entry point) |
| backend | `backend/src/main/java/com/serviceforge/ServiceForgeApplication.java:12` | Spring Boot `main`; port 8080 at `backend/src/main/resources/application.properties:2` |
| mcp-server | `mcp-server/src/index.ts:17` | stdio server started here; named `serviceforge-dispatch` at `mcp-server/src/server.ts:45` |
| Dispatcher to frontend | `frontend/src/app/app.component.html:25`, `frontend/src/app/app.module.ts:14-19` | screens rendered via router-outlet and route table |
| frontend to backend, 9 HTTP edges, INFERRED | `frontend/src/app/services/parts.service.ts:14-32`, `frontend/src/app/services/technician.service.ts:15-25`, `frontend/src/app/services/job-board.service.ts:13-22` | `modernization/analyse/code-graph-raw.md` (HTTP rows); each confirmed by reading the URL (`modernization/analyse/context-map.md`, relationships) |
| AI model host to mcp-server | `mcp-server/src/index.ts:17` | stdio transport |
| mcp-server to backend, HTTP | `mcp-server/src/client.ts:4`, `mcp-server/src/client.ts:43` | `BASE_URL` default `http://localhost:8080` and `fetchImpl(BASE_URL + path)`; the graph holds no module edge for it (`modernization/analyse/code-graph.md`, modules and coupling), so this is read from source, not graph-derived |
| MockDataStore (in-memory) | `backend/src/main/java/com/serviceforge/data/MockDataStore.java:18-27` | seeded lists; no database (Not found in source code, searched "jdbc", "jpa", "hibernate", "datasource" in `backend/pom.xml`, `backend/src/main`; `modernization/scan/technology-context.md`) |
| backend to MockDataStore | `backend/src/main/java/com/serviceforge/service/PartService.java:49-57`, `backend/src/main/java/com/serviceforge/service/JobBoardService.java:19` | constructor injection |

Direction: nothing in the backend calls the MCP server or the frontend (`modernization/analyse/context-map.md`, direction note).

## External systems the code calls

| System | Finding | Evidence |
|---|---|---|
| Third-party HTTP APIs, payment, email, SMS, identity provider | Not found in source code (searched `RestTemplate`, `WebClient`, `https://` in `backend/src/main`, `frontend/src/app`; `fetch` in `mcp-server/src` is used only by `client.ts`) | `mcp-server/src/client.ts:43`, `frontend/src/environments/environment.ts:3` |
| Database | Not found in source code (searched "jdbc", "jpa", "hibernate", "datasource") | `modernization/scan/technology-context.md` |
| Message broker, cache | Not found in source code (searched "kafka", "rabbit", "redis", "@Cacheable" in `backend/pom.xml`, `backend/src/main`) | `backend/pom.xml:24-38` lists only web and validation starters |
| MCP client (AI model host) | an inbound caller, not something the code calls | `mcp-server/src/index.ts:17` |

The one outbound dependency is `mcp-server` to `backend`, redirectable through `SERVICEFORGE_BASE_URL` (`mcp-server/src/client.ts:4`). Hosts and ports in source are localhost literals; any deployment topology beyond them is NEEDS-EVIDENCE.

## Trust and exposure at the boundary

- Every route of the backend is open to any caller that can reach port 8080; six routes write (`modernization/analyse/context-map.md`, verification of lead 1). Scope, confirmation and call budget exist only inside the `mcp-server` process (`mcp-server/src/server.ts:11-18`, `mcp-server/src/server.ts:118`).
- CORS is a hard-coded literal for `http://localhost:4200`; the property `serviceforge.cors.allowed-origin` is never read (`backend/src/main/java/com/serviceforge/ServiceForgeApplication.java:21-23`, `backend/src/main/resources/application.properties:5`).
- Personal data crossing the boundary (customer name, reservation `user` and `notes`) is listed in `modernization/scan/compliance-map.md` (PII-01 to PII-04). Output to the AI model host is redacted for email, card and phone patterns only (`mcp-server/src/sanitize.ts:38-41`).

## Out of scope

- Factory material: `pipeline/`, `docs/`, `memory_pipeline/`, `scripts/`, `plugins/`, `training/`, `.claude/`, `.github/`, and the root `.mcp.json`, which configures developer tooling and is not part of the subject (`modernization/README.md`).
- The AI model, its host application and whoever starts `mcp-server` (no source in the subject).
- Browsers, language runtimes and operating-system concerns.
- Infrastructure: Not found in source code (searched Dockerfile, docker-compose, Jenkinsfile, `*.yml`, `*.yaml` under `backend/`, `frontend/`, `mcp-server/`; `modernization/scan/technology-context.md`).

## Traceability

Two diagrams, each followed by its own traceability table (6 rows and 9 rows). Contexts and relationships come from `modernization/analyse/context-map.md`; scan findings (no authentication, CORS literal, PII exposure) are carried forward unchanged from `modernization/scan/cve-sast-secrets-report.md` and `modernization/scan/compliance-map.md`.

## Open questions

- NEEDS-EVIDENCE: who launches `mcp-server` and with which scope and call limit in practice; the code reads `SERVICEFORGE_SCOPE` and `MAX_CALLS` (`mcp-server/src/index.ts:10-11`) but the subject fixes no values.
- NEEDS-EVIDENCE: expected number of dispatchers or concurrent callers; no figure exists in the subject.
- NEEDS-EVIDENCE: any deployment other than localhost; the only hosts in source are `localhost:8080` and `localhost:4200`.
