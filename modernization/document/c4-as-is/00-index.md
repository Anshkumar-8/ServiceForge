# 00 Index

Status: draft

Subject: `backend/`, `frontend/` and `mcp-server/` at tag `legacy-frozen-v1`. Evidence tier: tier-1 tree-sitter AST graph, 263 nodes and 324 edges (EXTRACTED 210, INFERRED 45, AMBIGUOUS 69), from `node scripts/re/graph-query.mjs stats`. As-is only; this index records what exists and decides nothing.

## Summary

ServiceForge at the checkpoint is a field-service dispatch tool made of three independently built containers with no shared build: the backend (Java 17, Spring Boot 3.2.5, in-memory), the Angular frontend (Angular 17.3) and the MCP server (Node, TypeScript) (`backend/pom.xml:7-12`, `frontend/package.json:14`, `mcp-server/package.json:13-14`). The catalog holds fourteen features in four bounded contexts: Technician scheduling, Parts reservation, Dispatcher job board and Dispatcher MCP gateway (`modernization/analyse/context-map.md:7-14`, `modernization/specify/functional-requirements.md:9-26`). The backend exposes 15 HTTP routes (section 03). Both the Angular frontend and the MCP server call it, and nothing calls back.

Headline facts carried from the sections (details and citations live there):

- No database, no authentication and no CI/CD system exist in the subject (sections 02, 05, 06, 07, 08).
- Scan status is not clean. Dependency CVEs read 0 but the npm audits and the Maven scan did not run, so CVE status is NEEDS-EVIDENCE. SAST read 0 from a regex fallback only. Secrets read 0. The PII scan has 27 findings: 24 on `customerName` and 3 false positives (section 06; `modernization/scan/cve-sast-secrets-report.md:20`, `modernization/scan/cve-sast-secrets-report.md:37-42`).
- Job booking (Technician scheduling) has no synchronisation; the reservation ledger in `PartService` runs under one monitor lock. Behaviour under concurrency was reasoned from code, not run (sections 03, 07, 09).
- A failed `@Valid` on `POST /api/jobs` has no handler that produces an `ApiError`; the body returned is NEEDS-EVIDENCE (sections 01, 06, 07, 09).

## Sections

All nine sections carry `Status: draft`. None is approved.

| File | Section | One-line summary | Status |
|---|---|---|---|
| `01-business.md` | 01 Business | Fourteen features in four contexts; one actor (the dispatcher); the 45-minute travel buffer, stock computed from reservations, a replaceable confirm-time check and MCP guardrails | draft |
| `02-context.md` | 02 System context (C4 L1) | Dispatcher and an AI model host reach one system; the only outbound call is `mcp-server` to the backend; no database or third-party HTTP | draft |
| `03-containers.md` | 03 Containers (C4 L2) | Three containers, two in-memory stores, 15-route REST API, stdio for MCP | draft |
| `04-components.md` | 04 Components (C4 L3) | Backend controllers, services and `MockDataStore`; Angular components and services; MCP modules; build and test commands; no lint command | draft |
| `05-tech-stack.md` | 05 Technology | Versions and pins per container; Spring starter versions not resolved offline | draft |
| `06-security.md` | 06 Security | Scan findings carried forward unchanged; no authentication; injection sanitiser in the MCP server | draft |
| `07-data.md` | 07 Data | Four entities, three in-memory stores, PII flows, consistency boundaries | draft |
| `08-cicd.md` | 08 CI/CD | Not found in source code: any CI/CD pipeline; per-container build and test commands (`modernization/document/c4-as-is/08-cicd.md:7`) | draft |
| `09-cross-cutting.md` | 09 Cross-cutting | Error handling, logging, validation, concurrency, configuration, observability | draft |

## Component glossary

These are the names every section uses. Where a simple name is shared by two things, qualify it by container.

### Containers

| Name | Kind | Source |
|---|---|---|
| backend | container, Java 17, Spring Boot 3.2.5 | `backend/src/main/java/com/serviceforge/ServiceForgeApplication.java:10-13`, `backend/pom.xml:7-12` |
| Angular frontend | container, Angular 17.3 | `frontend/src/app/app.module.ts:21-41` |
| MCP server | container, Node TypeScript, server name `serviceforge-dispatch` | `mcp-server/src/server.ts:44-45` |

### Bounded contexts

| Name | Kind | Source |
|---|---|---|
| Technician scheduling | bounded context | `modernization/analyse/context-map.md:7-14` |
| Parts reservation | bounded context | `modernization/analyse/context-map.md:7-14` |
| Dispatcher job board | bounded context | `modernization/analyse/context-map.md:7-14` |
| Dispatcher MCP gateway | bounded context (the MCP server process itself) | `modernization/analyse/context-map.md:7-14` |

### Backend components

| Name | Kind | Source |
|---|---|---|
| `DispatchController` | controller (routes of three contexts, one unused `MockDataStore` field) | `backend/src/main/java/com/serviceforge/controller/DispatchController.java:28-29` |
| `JobController` | controller | `backend/src/main/java/com/serviceforge/controller/JobController.java:15-26` |
| `ReservationController` | controller | `backend/src/main/java/com/serviceforge/controller/ReservationController.java:22-45` |
| `TechnicianController` | controller | `backend/src/main/java/com/serviceforge/controller/TechnicianController.java:15-40` |
| `TechnicianAvailabilityService` | service | `backend/src/main/java/com/serviceforge/service/TechnicianAvailabilityService.java:20-34` |
| `PartService` | service (holds the reservation ledger, `lock` and idempotency memory) | `backend/src/main/java/com/serviceforge/service/PartService.java:34-41` |
| `JobBoardService` (backend) | service | `backend/src/main/java/com/serviceforge/service/JobBoardService.java:14-19` |
| `ReservationCritic` | interface (policy seam) | `backend/src/main/java/com/serviceforge/service/ReservationCritic.java:9` |
| `DefaultReservationCritic` | component, implements `ReservationCritic` | `backend/src/main/java/com/serviceforge/service/DefaultReservationCritic.java:14-19` |
| `MockDataStore` | in-memory store (technicians, jobs, parts), seeded at start-up | `backend/src/main/java/com/serviceforge/data/MockDataStore.java:22-27` |
| `ApiError` | DTO (one `message` field) | `backend/src/main/java/com/serviceforge/dto/ApiError.java:3` |
| `BookJobRequest` | DTO with bean validation | `backend/src/main/java/com/serviceforge/dto/BookJobRequest.java:8` |

### Frontend components

| Name | Kind | Source |
|---|---|---|
| `AppModule` | NgModule | `frontend/src/app/app.module.ts:21-41` |
| `AppComponent` | component (`app-root`) | `frontend/src/app/app.component.ts:3-8` |
| `DashboardComponent` | component (layout) | `frontend/src/app/dashboard/dashboard.component.ts:4-8` |
| `TechnicianCalendarComponent` | component | `frontend/src/app/technician-calendar/technician-calendar.component.ts:6-22` |
| `PartsReservationComponent` | component | `frontend/src/app/parts-reservation/parts-reservation.component.ts:5-22` |
| `JobBoardComponent` | routed component | `frontend/src/app/job-board/job-board.component.ts:28-41` |
| `HowItWorksComponent` | routed presentation page | `frontend/src/app/how-it-works/how-it-works.component.ts:3-9` |
| `TechnicianService` | service | `frontend/src/app/services/technician.service.ts:8-13` |
| `PartsService` | service | `frontend/src/app/services/parts.service.ts:7-12` |
| `JobBoardService` (frontend) | service | `frontend/src/app/services/job-board.service.ts:7-11` |

### MCP server components

| Name | Kind | Source |
|---|---|---|
| `index.ts` | stdio entry | `mcp-server/src/index.ts:1-18` |
| `server.ts` | `createServer`, six tools | `mcp-server/src/server.ts:44-45` |
| `scope.ts` | guard (`parseScope`, `WRITE_TOOLS`) | `mcp-server/src/scope.ts:5-14` |
| `confirm.ts` | guard (`requireConfirmation`) | `mcp-server/src/confirm.ts:10-13` |
| `sanitize.ts` | guard (injection mark, redaction) | `mcp-server/src/sanitize.ts:10` |
| `CallBudget` (`budget.ts`) | guard, process-local call cap | `mcp-server/src/budget.ts:8-9` |
| `client.ts` | HTTP client to the backend (`callBackend`) | `mcp-server/src/client.ts:4` |

## Traceability

| Item | Source | Evidence |
|---|---|---|
| Container names and technology | `modernization/document/c4-as-is/03-containers.md` (Summary table), `modernization/document/c4-as-is/04-components.md` (Summary) | agree with the sections |
| Context names and feature count | `modernization/analyse/context-map.md:7-14`, `modernization/specify/functional-requirements.md:9-26` | four contexts, F-1 to F-14 |
| Component names | `modernization/document/c4-as-is/04-components.md` (4.1 to 4.3 tables) | names copied verbatim |
| Graph size | `node scripts/re/graph-query.mjs stats` | 263 nodes, 324 edges, 39 entry points, 26 unresolved |
| Coupling | `node scripts/re/graph-query.mjs coupling` | service to model 76, service to dto 44, controller to dto 30, data to model 26, service to data 25, controller to service 22, frontend services to controller 9 (HTTP), data to dto 4, controller to data 1, dashboard template edges 2 |
| Scan figures in the headline | `modernization/scan/cve-sast-secrets-report.md:20`, `modernization/scan/cve-sast-secrets-report.md:37-42` | as quoted in section 06 |
| Section status | each file header | all `Status: draft` |

## Open questions

Consolidated from the sections. Every item is NEEDS-EVIDENCE unless marked.

1. Dependency CVE status for the Angular frontend, the MCP server and all Maven dependencies; no scan completed (sections 05, 06).
2. Response body Spring returns for a failed `@Valid` on `POST /api/jobs`, and what the frontend and MCP server see (sections 01, 03, 06, 07, 09).
3. Behaviour of concurrent `bookJob` calls, and of a booking racing a reservation that reads `jobs`; reasoned from code, never run (sections 03, 06, 07, 09).
4. Intended actor population and whether the unauthenticated write surface (six write routes) is intended outside a demo (section 01).
5. Service-level numbers (availability, latency, throughput, user counts): none in the source (sections 01, 02, 09).
6. Who launches the MCP server and with which `SERVICEFORGE_SCOPE` and `MAX_CALLS`; any deployment other than localhost (sections 02, 03).
7. Angular dev-server port: `angular.json` sets none and `frontend/package.json:5` runs plain `ng serve`; sections 03 and 08 share this NEEDS-EVIDENCE.
8. Pass or fail state of the test suites (section 04).
9. Resolved Spring Boot starter versions, test engine, JDK distribution and Node version (sections 05, 08).
10. Retention, consent and erasure rules for `customerName`, technician `name`, reservation `user` and `notes` (section 06).
11. Whether a CI/CD system exists outside the repository and how frontend and MCP server tests are meant to run before merge (section 08).
12. Frontend `console` logging and any `environment.prod` file were not searched in a dedicated pass (section 09).

## Suspected injection

None found in the files read for this index. Section 08 was checked in full at the orchestrator's request: no line addresses an agent.
