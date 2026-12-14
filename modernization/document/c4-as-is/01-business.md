# 01 Business

Status: draft

## Summary

ServiceForge as it stands at tag `legacy-frozen-v1` is a field-service dispatch tool. It has fourteen catalogued features (F-1 to F-14) grouped into four bounded contexts: Technician scheduling, Parts reservation, Dispatcher job board and Dispatcher MCP gateway (`modernization/analyse/context-map.md:7-14`; feature index in `modernization/specify/functional-requirements.md:9-26`). The only actor the code and the catalog describe is the dispatcher, who works through a browser screen or through an AI assistant connected to the MCP server. The code defines no roles, users or login (see Actors). The business rules that shape the architecture are the 45-minute travel buffer on bookings, stock availability computed from reservations and never decremented, a replaceable confirm-time rule check, and, in the MCP server only, scope, confirmation and call-budget guardrails. Data is in-memory and seeded at start-up (`backend/src/main/java/com/serviceforge/data/MockDataStore.java:19-21`). Evidence tier: tier-1 AST graph (`modernization/analyse/code-graph-raw.md`) plus read source lines.

## Capabilities

Source: `modernization/specify/functional-requirements.md`. Context names are those of `modernization/analyse/context-map.md`.

| Id | Capability (business language) | Context | Reached from |
|---|---|---|---|
| F-1 | Browse technicians and their scheduled jobs | Technician scheduling | screen, 3 routes |
| F-2 | Book a job for a technician, refused on conflict | Technician scheduling | screen, 1 route |
| F-3 | Check whether a technician is free in a window | Technician scheduling | 1 route, MCP tool `get_technician_availability`; no screen |
| F-4 | Review all jobs on the job board with date and status filters | Dispatcher job board | screen, 1 route, MCP tool `get_jobs` |
| F-5 | Check parts stock, one part, and low stock | Parts reservation | screen, 3 routes, MCP tool `get_part_stock`; low-stock route has no screen |
| F-6 | Hold one part for a job | Parts reservation | screen, 1 route, MCP tool `reserve_part` |
| F-7 | Hold several parts for a job in one idempotent, all-or-nothing request | Parts reservation | 1 route, API only |
| F-8 | Confirm a held reservation through the critic | Parts reservation | screen (Confirm button), 1 route |
| F-9 | Release reserved stock (delete route, and status-change route) | Parts reservation | screen, 2 routes, MCP tool; the status-change route is external only |
| F-10 | Review active reservations | Parts reservation | screen, 1 route, MCP tool `list_reservations` |
| F-11 | Let an AI dispatcher assistant work within guardrails | Dispatcher MCP gateway | MCP server over stdio |
| F-12 | Navigate the application (shell, dashboard, routing) | none (frontend shell) | browser |
| F-13 | Read the in-app guide ("How it works") | none (frontend page, no API call) | browser |
| F-14 | Start the service with demo data and browser access | none (backend start-up) | process start |

Features F-12 and F-13 sit in no bounded context (`modernization/analyse/context-map.md:16`). F-3, the low-stock route of F-5, F-7 and the status-change release route of F-9 are served by the backend but used by no screen; the catalog records them as public API (`modernization/specify/functional-requirements.md:114`, `modernization/specify/functional-requirements.md:198`, `modernization/specify/functional-requirements.md:238`, `modernization/specify/functional-requirements.md:304`).

## Actors

| Actor | What the sources say | Evidence |
|---|---|---|
| Dispatcher (browser user) | Every screen feature's purpose is written from the dispatcher's view | `modernization/specify/functional-requirements.md:32`, `modernization/specify/functional-requirements.md:66`, `modernization/specify/functional-requirements.md:134`, `modernization/specify/functional-requirements.md:272` |
| AI dispatcher assistant (MCP client) | A model connected to the MCP server over stdio calling six tools | `modernization/specify/functional-requirements.md:364` |
| External API caller | Callers of routes no screen or tool uses (F-7, status-change release, low stock) | `modernization/specify/functional-requirements.md:238` |
| Technician | A data record (`id`, `name`, `region`), not a user of the system | `backend/src/main/java/com/serviceforge/model/Technician.java:5-7` |

Not found in source code: any role, login, permission or user identity. Searched: `role`, `authorit`, `principal` (case-insensitive) in `backend/src/main` returned no file; no security dependency in `backend/pom.xml:24-38` (`modernization/analyse/context-map.md`, lead "No auth on write endpoints", CONFIRMED). The reservation `user` is a free-text request field, not an identity (same lead). Whether a customer portal exists: Not found in source code (the catalog lists no customer-facing feature, `modernization/specify/functional-requirements.md:9-26`).

## Business rules that shape the architecture

Source: `modernization/analyse/business-rules.md` (BR ids), re-checked at the cited lines.

| Rule | Statement | Architectural consequence | Evidence |
|---|---|---|---|
| BR-3 | A technician cannot hold two non-cancelled jobs whose windows, each padded by 45 minutes after its end, overlap; exactly 45 minutes is allowed | One overlap predicate shared by booking and availability | `backend/src/main/java/com/serviceforge/service/TechnicianAvailabilityService.java:30`, `backend/src/main/java/com/serviceforge/service/TechnicianAvailabilityService.java:67-72`, `backend/src/main/java/com/serviceforge/service/TechnicianAvailabilityService.java:102-106` |
| AC-2.10 | The booking conflict check and save are not guarded by a lock | Technician scheduling has no transaction boundary | `backend/src/main/java/com/serviceforge/service/TechnicianAvailabilityService.java:58-85` |
| BR-8 | Available stock = on hand minus HELD and CONFIRMED reservations on non-cancelled jobs; on-hand is never decremented | Availability is derived, never stored | `backend/src/main/java/com/serviceforge/service/PartService.java:326-335`, `backend/src/main/java/com/serviceforge/model/ReservationStatus.java:8-10` |
| BR-11 | Only a `SCHEDULED` job can reserve parts | Parts reservation reads Technician scheduling state (conformist, read-only) | `backend/src/main/java/com/serviceforge/service/PartService.java:113-116` |
| BR-13 | Reservation cannot exceed available stock; check and write are atomic under one monitor | Parts reservation is the one context with a transaction boundary (`lock` in `PartService`) | `backend/src/main/java/com/serviceforge/service/PartService.java:41`, `backend/src/main/java/com/serviceforge/service/PartService.java:120-124` |
| BR-15, BR-16 | Job-route reserve is idempotent by `requestId` and all-or-nothing | Remembered requests are kept in memory and never expired | `backend/src/main/java/com/serviceforge/service/PartService.java:167-215` |
| BR-17, BR-18 | Confirm applies to `HELD` only; a critic approves (`CONFIRMED`) or rejects (`REJECTED`, frees stock); the default critic is a plain rule check | A replaceable critic seam (`DefaultReservationCritic`) | `backend/src/main/java/com/serviceforge/service/PartService.java:231-248`, `backend/src/main/java/com/serviceforge/service/DefaultReservationCritic.java:25-39` |
| BR-19, BR-20 | Two release routes with different semantics (status change vs row delete) | Screen and MCP tool use only the delete route | `backend/src/main/java/com/serviceforge/service/PartService.java:133-143`, `backend/src/main/java/com/serviceforge/service/PartService.java:254-262` |
| BR-24 | MCP scope is `read` unless set to `dispatch`; write tools exist only in `dispatch` | Write access is gated inside the MCP process only; the backend does not check | `mcp-server/src/scope.ts:10-15`, `mcp-server/src/server.ts:118` |
| BR-25 | A write tool does nothing unless `confirmed` is exactly `true` | Confirmation lives in Dispatcher MCP gateway | `mcp-server/src/confirm.ts:13-14` |
| BR-26 | At most `MAX_CALLS` (default 100) backend calls per session; an identical call failing 3 times is refused | Process-local `CallBudget` state | `mcp-server/src/budget.ts:8-18`, `mcp-server/src/budget.ts:36-52` |
| BR-27 | Output returned to the model is prefixed as data, instruction-like strings replaced, emails, card-like and phone-like numbers redacted | Sanitiser sits in the MCP process | `mcp-server/src/sanitize.ts:10-11`, `mcp-server/src/sanitize.ts:19-28` |
| BR-28 | Each backend call from the MCP server times out after 5000 ms | MCP gateway is a client of the published HTTP API | `mcp-server/src/client.ts:5` |

Two behaviours that the business owner may not expect are carried forward as found. No production code moves a job to `CANCELLED` or `COMPLETED`, yet reservation rules branch on those statuses (`backend/src/main/java/com/serviceforge/service/PartService.java:113`, `backend/src/main/java/com/serviceforge/service/PartService.java:331`; `modernization/analyse/context-map.md`, Leaks and gaps). The `region` of a technician is displayed and used by no rule (`modernization/specify/functional-requirements.md:48`).

## Diagram 1: capabilities by context

```mermaid
flowchart LR
  D["Dispatcher (browser user)"]
  A["AI dispatcher assistant (MCP client)"]
  X["External API caller"]
  FE["Angular frontend"]
  GW["Dispatcher MCP gateway"]
  TS["Technician scheduling (F-1, F-2, F-3)"]
  JB["Dispatcher job board (F-4)"]
  PR["Parts reservation (F-5 to F-10)"]
  D -->|"uses"| FE
  A -->|"stdio tools (F-11)"| GW
  FE -->|"HTTP /api, INFERRED"| TS
  FE -->|"HTTP /api, INFERRED"| JB
  FE -->|"HTTP /api, INFERRED"| PR
  GW -->|"HTTP, read by source"| TS
  GW -->|"HTTP, read by source"| JB
  GW -->|"HTTP, read by source"| PR
  X -->|"HTTP /api"| PR
  PR -->|"reads job status, conformist"| TS
  JB -->|"reads jobs, conformist"| TS
```

### Traceability: Diagram 1

| Element | Source | Evidence |
|---|---|---|
| Dispatcher (browser user) | `modernization/specify/functional-requirements.md:32` | purpose text of F-1 |
| AI dispatcher assistant (MCP client) | `modernization/specify/functional-requirements.md:364` | purpose text of F-11 |
| External API caller | `modernization/specify/functional-requirements.md:238` | F-7 API-only route |
| Angular frontend | `modernization/analyse/context-map.md:20` | listed as customer of the published API |
| Dispatcher MCP gateway | `mcp-server/src/client.ts:1-5` | separate process, client of backend HTTP API |
| Technician scheduling | `modernization/analyse/context-map.md:9` | context row |
| Dispatcher job board | `modernization/analyse/context-map.md:11` | context row |
| Parts reservation | `modernization/analyse/context-map.md:10` | context row |
| Arrow Dispatcher to Angular frontend | `frontend/src/main.ts:1` | Angular bootstrap entry point |
| Arrow Angular frontend to Technician scheduling (INFERRED) | `frontend/src/app/services/technician.service.ts:15-25` | HTTP edges from services to controllers, confirmed by URL |
| Arrow Angular frontend to Dispatcher job board (INFERRED) | `frontend/src/app/services/job-board.service.ts:13-22` | job board service URL |
| Arrow Angular frontend to Parts reservation (INFERRED) | `frontend/src/app/services/parts.service.ts:14-32` | parts service URLs |
| Arrow AI assistant to gateway | `mcp-server/src/index.ts:1` | MCP server entry (stdio) |
| Arrow gateway to Technician scheduling | `mcp-server/src/server.ts:75-80` | availability call |
| Arrow gateway to Dispatcher job board | `mcp-server/src/server.ts:58` | job list call |
| Arrow gateway to Parts reservation | `mcp-server/src/server.ts:95`, `mcp-server/src/server.ts:114`, `mcp-server/src/server.ts:140-143`, `mcp-server/src/server.ts:170` | parts, reserve, release, reservations calls |
| Arrow External API caller to Parts reservation | `backend/src/main/java/com/serviceforge/controller/ReservationController.java:31-34` | job-scoped reserve route used by no screen or tool |
| Arrow Parts reservation to Technician scheduling | `backend/src/main/java/com/serviceforge/service/PartService.java:111-116` | reads `Job` by id and status (EXTRACTED) |
| Arrow Dispatcher job board to Technician scheduling | `backend/src/main/java/com/serviceforge/service/JobBoardService.java:24`, `backend/src/main/java/com/serviceforge/service/JobBoardService.java:33-35` | reads jobs and technician name |

## Diagram 2: reservation life cycle (business view)

```mermaid
flowchart LR
  S(("start")) -->|"reserve"| H["HELD"]
  H -->|"confirm, critic approves"| C["CONFIRMED"]
  H -->|"confirm, critic rejects"| R["REJECTED"]
  H -->|"release by status change"| L["RELEASED"]
  C -->|"release by status change"| L
  H -->|"release by delete"| G(("row removed"))
  C -->|"release by delete"| G
```

### Traceability: Diagram 2

| Element | Source | Evidence |
|---|---|---|
| HELD, CONFIRMED, REJECTED, RELEASED states | `backend/src/main/java/com/serviceforge/model/ReservationStatus.java:8-10` | `isActive` is HELD or CONFIRMED; REJECTED and RELEASED are inactive (BR-8, BR-17) |
| reserve to HELD | `backend/src/main/java/com/serviceforge/service/PartService.java:102-130` | sku-route reserve creates the row |
| confirm to CONFIRMED or REJECTED | `backend/src/main/java/com/serviceforge/service/PartService.java:231-248` | critic decision |
| release by status change | `backend/src/main/java/com/serviceforge/service/PartService.java:256-260` | active becomes RELEASED |
| release by delete (removes row, any status) | `backend/src/main/java/com/serviceforge/service/PartService.java:133-143` | BR-20 |

## Traceability

| Claim | Source | Evidence |
|---|---|---|
| Fourteen features, four contexts | `modernization/specify/functional-requirements.md:9-26`, `modernization/analyse/context-map.md:7-14` | feature index and context table |
| In-memory seeded data | `backend/src/main/java/com/serviceforge/data/MockDataStore.java:19-21` | no database |
| No roles or identity | `backend/pom.xml:24-38` | no security dependency; grep for `role`, `authorit`, `principal` in `backend/src/main` found nothing |
| 45-minute buffer | `backend/src/main/java/com/serviceforge/service/TechnicianAvailabilityService.java:30` | constant |
| Availability derived | `backend/src/main/java/com/serviceforge/service/PartService.java:326-335` | formula |
| Region is display only | `modernization/specify/functional-requirements.md:48` | AC-1.9 |
| MCP guardrails | `mcp-server/src/scope.ts:10-15`, `mcp-server/src/confirm.ts:13-14`, `mcp-server/src/budget.ts:8-18`, `mcp-server/src/sanitize.ts:10-11`, `mcp-server/src/client.ts:5` | BR-24 to BR-28 |
| No cancel or complete transition in production code | `backend/src/main/java/com/serviceforge/service/PartService.java:113` | branch reachable only from tests, per `modernization/analyse/dead-code-candidates-raw.md` |
| Job board in-flight replace and read-only | `modernization/specify/functional-requirements.md:147` | AC-4.6 |

## Open questions

1. Who is the intended actor population (dispatcher only, or also technicians and customers)? The code defines no roles, and the catalog lists no customer-facing feature. NEEDS-EVIDENCE.
2. Which business process sets a job to `CANCELLED` or `COMPLETED`? No production code does (see above); the reservation rules assume it happens.
3. Is the unauthenticated write surface (six write routes) intended outside a demo? The scan lead is CONFIRMED (`modernization/analyse/context-map.md`, Verification of the four Phase 1 leads); intent is NEEDS-EVIDENCE.
4. Behaviour for a booking request that fails bean validation (response body) is framework-produced and was not run: NEEDS-EVIDENCE (`modernization/specify/functional-requirements.md:75`).
5. No service-level numbers (availability, latency, throughput) appear in the source: NEEDS-EVIDENCE.

## Suspected injection

None found in the files read for this section.
