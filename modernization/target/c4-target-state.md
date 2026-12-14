# C4 target state

Status: draft. Each element maps to its legacy counterpart.

## Level 1 — System context

```mermaid
flowchart LR
  user([Dispatcher / customer-service user])
  ai([AI assistant - MCP client])
  sf[ServiceForge]
  user -->|browser| sf
  ai -->|MCP over stdio| sf
```

## Level 2 — Containers

```mermaid
flowchart LR
  user([User]) --> spa[Frontend SPA<br/>React + TypeScript + Vite]
  spa -->|REST /api| api[Backend API<br/>Java 21 + Spring Boot 3.x]
  ai([AI assistant]) -->|stdio| mcp[Dispatcher MCP Server<br/>Node 22 + TypeScript]
  mcp -->|REST, 5 s timeout| api
  api --- store[(In-memory store)]
```

| Container | Legacy counterpart |
|---|---|
| Frontend SPA | `frontend/` (Angular ^17.3) |
| Backend API | `backend/` (Spring Boot 3.2.5, Java 17) |
| Dispatcher MCP Server | `mcp-server/` |

## Level 3 — Backend components

```mermaid
flowchart TB
  ctl[Controllers + ApiErrorAdvice] --> svc1[TechnicianAvailabilityService]
  ctl --> svc2[JobBoardService]
  ctl --> svc3[PartService]
  svc3 --> critic[ReservationCritic]
  svc1 --> store[(MockDataStore - one lock)]
  svc2 --> store
  svc3 --> store
```

| Component | Legacy counterpart |
|---|---|
| Controllers + `ApiErrorAdvice` | `DispatchController`, `JobController`, `ReservationController`, `TechnicianController` (per-controller handlers) |
| `TechnicianAvailabilityService` | same name, 45-minute buffer |
| `JobBoardService` | same name |
| `PartService` + `ReservationCritic` | same names |
| `MockDataStore` | same name, no locking today |

## Level 3 — MCP components

`server` (tools, scope-gated writes) → `client` (fetch, 5 s timeout) → backend. Guardrails: `budget`, `confirm`, `sanitize`, `scope`. Same as legacy.

## Level 3 — SPA components

Shell (router, nav) → screens (dashboard with calendar and parts, job board, how-it-works) → services (technician, parts, job-board) → models. Same split as `frontend/src/app`.
