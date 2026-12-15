# NFR baseline

Status: draft

## Method

Only a value found in the repository is a target, and it is cited `path:L`. A search was run for each quality attribute below; where no value exists the row is NEEDS-EVIDENCE with the search named. Nothing here is a measurement: no load test, profiler or monitoring output exists in the subject. Every row has an id (`NFR-nn`) so the target design can budget it by id.

Searches run over `backend/src/main`, `frontend/src/app`, `frontend/src/environments`, `mcp-server/src` (non-test files): "timeout", "retry", "cache", "pagina", "rate", "limit", "@Scheduled", "@Async", "@Transactional", "security", "authoriz", "authenticat", "bearer", "password", "interceptor", "logger", "System.out".

## Measured targets

Values that exist in code or configuration.

| Id | Attribute | Value | Evidence |
|---|---|---|---|
| NFR-01 | Travel buffer between a technician's jobs | 45 minutes | `backend/src/main/java/com/serviceforge/service/TechnicianAvailabilityService.java:30` |
| NFR-02 | MCP server timeout for each backend call | 5000 ms | `mcp-server/src/client.ts:5`, `mcp-server/src/client.ts:41` |
| NFR-03 | MCP server default call budget per session | 100 calls | `mcp-server/src/budget.ts:8` |
| NFR-04 | MCP identical-failure retry cap | 3 | `mcp-server/src/budget.ts:9` |
| NFR-05 | MCP budget soft warning | at 80 percent of the budget | `mcp-server/src/budget.ts:49` |
| NFR-06 | MCP error text cap | 300 characters | `mcp-server/src/sanitize.ts:11`, `mcp-server/src/sanitize.ts:62` |
| NFR-07 | Maximum length of reservation `requestId` and `user` | 100 characters each | `backend/src/main/java/com/serviceforge/service/PartService.java:275`, `backend/src/main/java/com/serviceforge/service/PartService.java:284-292` |
| NFR-08 | Maximum length of reservation `notes` | 500 characters | `backend/src/main/java/com/serviceforge/service/PartService.java:294-296` |
| NFR-09 | Minimum reservation quantity | 1 | `backend/src/main/java/com/serviceforge/service/PartService.java:106-108` |
| NFR-10 | Low-stock threshold range | whole number from 0 to the largest 32-bit integer | `backend/src/main/java/com/serviceforge/controller/DispatchController.java:104-113` |
| NFR-11 | Backend listen port | 8080 | `backend/src/main/resources/application.properties:2` |

## NEEDS-EVIDENCE

| Id | Attribute | Search and result |
|---|---|---|
| NFR-12 | Response-time or latency target | Not found in source code (searched: "latency", "ms", "response time", "SLA" in non-test `backend/src/main`, `frontend/src/app`, `mcp-server/src`). The only duration is NFR-02. NEEDS-EVIDENCE |
| NFR-13 | Throughput or concurrent-user target | Not found in source code (searched: "throughput", "concurrent", "rps", "load"). NEEDS-EVIDENCE |
| NFR-14 | Availability target | Not found in source code (searched: "uptime", "availability %", "SLA", "health" in `backend/`). NEEDS-EVIDENCE. Note that "availability" in the code means technician or stock availability, not service availability |
| NFR-15 | RPO and RTO, backup | Not found in source code (searched: "backup", "restore", "RPO", "RTO"); there is no persistent store to back up (`backend/src/main/java/com/serviceforge/data/MockDataStore.java:19-21`). NEEDS-EVIDENCE |
| NFR-16 | Data volume and growth | Not found in source code. Seed data is 3 technicians, 3 jobs and 5 parts (`backend/src/main/java/com/serviceforge/data/MockDataStore.java:32-53`); no size target. NEEDS-EVIDENCE |
| NFR-17 | Backend request timeout and client retry | Not found in source code (searched: "timeout", "retry" in `backend/src/main`, `frontend/src/app`). The only timeout is on the MCP client (NFR-02). NEEDS-EVIDENCE |
| NFR-18 | Pagination or result-size limits | Not found in source code (searched: "pagina", "limit", "page" in `backend/src/main`). The job and reservation lists return every row (`backend/src/main/java/com/serviceforge/service/JobBoardService.java:23-30`, `backend/src/main/java/com/serviceforge/service/PartService.java:147-158`). NEEDS-EVIDENCE |
| NFR-19 | Authentication, authorisation, rate limiting | Not found in source code (searched: "spring-security", "authenticat", "authoriz", "bearer", "password", "rate" in `backend/`, `frontend/src/app`, `mcp-server/src`). NEEDS-EVIDENCE |
| NFR-20 | Logging, metrics, tracing, audit | Not found in source code (searched: "Logger", "Slf4j", "System.out", "log." in `backend/src/main`; no actuator or metrics dependency at `backend/pom.xml:24-38`). The MCP server writes diagnostics to stderr only (`mcp-server/src/server.ts:9`). NEEDS-EVIDENCE |
| NFR-21 | Browser and device support, accessibility target | Not found in source code (searched: "browserslist", "WCAG", "aria" targets in `frontend/package.json`; one `aria-labelledby` attribute exists at `frontend/src/app/job-board/job-board.component.html:2` but no target). NEEDS-EVIDENCE |
| NFR-22 | Test coverage threshold | Not found in source code (searched: "coverage", "threshold" in `frontend/karma.conf.js`, `backend/pom.xml`). A coverage reporter is declared at `frontend/package.json:31` but no threshold. NEEDS-EVIDENCE |
| NFR-23 | Deployment, scaling, environments | Not found in source code (no Dockerfile, compose or CI file inside the subject; see `modernization/scan/technology-context.md`). The API base URL is hard-coded to localhost (`frontend/src/environments/environment.ts:3`). NEEDS-EVIDENCE |

## Observed characteristics

Facts about how the code behaves, with no target attached.

| Id | Characteristic | Evidence |
|---|---|---|
| NFR-24 | All state is in memory and is lost on restart | `backend/src/main/java/com/serviceforge/data/MockDataStore.java:19-21`, `backend/src/main/java/com/serviceforge/service/PartService.java:39` |
| NFR-25 | Reservation operations run under one in-process lock, so the backend is single-instance by construction | `backend/src/main/java/com/serviceforge/service/PartService.java:41`, `backend/src/main/java/com/serviceforge/service/PartService.java:61`, `backend/src/main/java/com/serviceforge/service/PartService.java:109` |
| NFR-26 | Job booking and the job list use plain lists with no synchronisation: Not found in source code (searched: "synchronized" in `backend/src/main/java/com/serviceforge/service/TechnicianAvailabilityService.java` and `backend/src/main/java/com/serviceforge/data/MockDataStore.java`) | `backend/src/main/java/com/serviceforge/data/MockDataStore.java:25-27`, `backend/src/main/java/com/serviceforge/service/TechnicianAvailabilityService.java:58-85` |
| NFR-27 | Available stock is recomputed by scanning every reservation on each read | `backend/src/main/java/com/serviceforge/service/PartService.java:326-335` |
| NFR-28 | Job-scoped reserve is idempotent by `requestId` and all-or-nothing across items; remembered requests are never expired | `backend/src/main/java/com/serviceforge/service/PartService.java:42-43`, `backend/src/main/java/com/serviceforge/service/PartService.java:171-219` |
| NFR-29 | Error contract: 400 invalid input, 404 unknown id, 409 conflict, 503 reservation critic unavailable, body is an `ApiError` with one `message` | `backend/src/main/java/com/serviceforge/controller/ReservationController.java:47-69`, `backend/src/main/java/com/serviceforge/dto/ApiError.java:5-8` |
| NFR-30 | MCP server tool output is redacted and injection-screened before the model sees it; write tools exist only in `dispatch` scope and need `confirmed: true` | `mcp-server/src/sanitize.ts:38-47`, `mcp-server/src/scope.ts:10-15`, `mcp-server/src/confirm.ts:13-14` |
| NFR-31 | CORS allows one origin, four methods, only for `/api/**` | `backend/src/main/java/com/serviceforge/ServiceForgeApplication.java:21-23` |
| NFR-32 | The job board UI validates the response shape before rendering and cancels an in-flight request when a new one starts | `frontend/src/app/job-board/job-board.component.ts:6-26`, `frontend/src/app/job-board/job-board.component.ts:48` |

## Suspected injection

None logged for this document.
