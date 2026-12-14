# Target architecture (E2 Step 1, iteration 1, draft)

Status: draft. Written by the architecture agent on 2026-12-14. Proposed only: nothing here is accepted until a person edits `modernization/gates/architecture-gate.md`, and this agent never writes `APPROVED`.

Classification tags used on every claim: `[Confirmed fact]` (true of the legacy, cited to an E1 document or `path:L`), `[Target intention]` (a to-be decision, no citation expected), `[ASSUMPTION]` (a gap in the inputs, carried to section 8). In tables the tag is in a `Class` column.

## 1. Purpose and Summary

[Target intention] This document designs the target of the ServiceForge conversion: the backend moves from Java 17 to Java 21 on a Spring Boot 3.x line with Maven, the Angular frontend is replaced by a React (TypeScript, Vite) frontend, and the Node MCP server is kept with upgraded dependencies. It stays a mock, in-memory system with no database. Behaviour stays 1:1 with the 14 features and 118 acceptance criteria of `modernization/specify/functional-requirements.md` and with the 163-test regression baseline (`modernization/document/test-baseline/regression-baseline.md`: 127 backend JUnit tests and 36 MCP `node --test` tests). Those are the user's stated preferences (`target/user-preferences.md`).

Summary of the decisions (each is an ADR in `target/adr-log.md`):

| Topic | Decision | ADR |
|---|---|---|
| Container boundaries | Three deployable units are kept: `Backend API`, `Web Frontend`, `MCP Server`. The backend is not split by bounded context. | ADR-001 |
| Backend | Java 21, Spring Boot 3.x (exact version open), Maven, package-by-layer kept | ADR-002 |
| Frontend | React with TypeScript and Vite, screen for screen, hash routing kept | ADR-003 |
| MCP | Same six tools, same guardrails, stdio kept, dependencies upgraded | ADR-004 |
| Data | `In-Memory Store` kept, seeded at start, no database | ADR-005 |
| Atomicity | One reservation ledger lock and `requestId` idempotency preserved | ADR-006 |
| Seven E1 leads | Six replicated, one fixed (the MCP tool text); each its own ADR | ADR-007 to ADR-013 |
| Parity | A `Parity Harness` replays one request script against the legacy tag and the target and the 163 baseline tests are ported unchanged | ADR-014 |
| Framework-produced bodies | Captured from the legacy first, then pinned | ADR-015 |
| Scanning, logging, UI labels | Dependency and SAST scans added to every build; PII-free logging added; stack labels in the UI text updated | ADR-016, ADR-017, ADR-018 |

[ASSUMPTION] The guardrails used are generic, not enterprise guidelines (section 2, Guidelines line). The prerequisite gate is not fully met (section 2, "Prerequisite gate result").

## 2. Scope and Constraints

**Graph tier:** [Confirmed fact] tier-1, tree-sitter AST (web-tree-sitter 0.25.10, tree-sitter-wasms 0.1.13), 263 nodes, 324 edges, 39 entry points; source `modernization/analyse/code-graph.md` ("Evidence tier"). HTTP edges between containers are INFERRED by the graph and were matched by hand in E1; the MCP server to backend edges are not graph edges and were read by hand (`modernization/analyse/code-graph.md`, "Modules and coupling").

**Skill file:** [Target intention] `.claude/skills/e2-target-architecture/SKILL.md`, `.claude/skills/e2-adr-writing/SKILL.md`, `.claude/skills/re-evidence-discipline/SKILL.md`; paths and gates from `modernization/README.md`.

**Guidelines:** [ASSUMPTION] Not supplied. The five guardrails in `target/guardrails.md` are generic and each is tagged ASSUMPTION. This is stated here and in the hand-off on purpose: the design is not checked against any enterprise rule.

### E1 inputs consumed

| Input | Used for | Class |
|---|---|---|
| `modernization/specify/functional-requirements.md` (14 features, 118 ACs) | section 9 coverage, parity target | Confirmed fact |
| `modernization/specify/scope-decision.md` (scope: full, Gate PENDING) | no module is dropped | Confirmed fact |
| `modernization/scan/nfr-baseline.md` (NFR-01 to NFR-32) | section 6 | Confirmed fact |
| `modernization/scan/compliance-map.md` (PII-01 to PII-04) | section 7 | Confirmed fact |
| `modernization/scan/cve-sast-secrets-report.md` | section 5 | Confirmed fact |
| `modernization/analyse/code-graph.md`, `context-map.md`, `business-rules.md`, `dead-code-analysis.md` | boundaries, rules, exclusions | Confirmed fact |
| `modernization/document/c4-as-is/*.md` | as-is containers and protocols | Confirmed fact |
| `modernization/document/test-baseline/regression-baseline.md` (163 tests, locked), `gap-scenarios.md` | parity proof (ADR-014) | Confirmed fact |
| `node scripts/re/graph-query.mjs coupling` and `god-nodes`, `node scripts/re/module-scores.mjs` (Step 0, run 2026-12-14) | boundary evidence | Confirmed fact |

### User preferences

[Confirmed fact] Recorded verbatim in `target/user-preferences.md`: Java 21 with Spring Boot 3.x and Maven; React with TypeScript and Vite; Node MCP server kept with upgraded dependencies; mock and in-memory, no real database; 1:1 with the 118 ACs and the 163-test baseline; the 13 Karma specs are not in the baseline. The no-database rule is also a project rule (`AGENTS.md`, "Coding conventions").

### Prerequisite gate result

The skill's gate (section 0 of `e2-target-architecture/SKILL.md`) is **not fully met**. The orchestrator instructed the agent to continue and to record this. These are provenance facts, not footnotes.

| Input | Required | Found | Class |
|---|---|---|---|
| `functional-requirements.md` | ACs with ids and source references | present, 118 ACs with ids `AC-<n>.<m>` and source tables | Confirmed fact |
| `nfr-baseline.md`, `compliance-map.md` | `Status: locked` and listed in `gates/locks.json` | both carry `Status: draft`; `modernization/gates/locks.json` does not exist | Confirmed fact |
| `code-graph.md`, `dead-code-analysis.md` | present, tier declared | present, tier-1 | Confirmed fact |
| `regression-baseline.md` | `Status: locked` and listed in `gates/locks.json` | `Status: locked` in the file; no `locks.json`, so no recorded SHA-256 | Confirmed fact |
| `gates/architecture-gate.md` | `APPROVED` written by a person | `Gate: PENDING`; `scope-gate.md` also PENDING | Confirmed fact |

[Confirmed fact] E1 validators scored Phase 2 at 97 (`modernization/gates/architecture-gate.md:7`) and Phase 3 at 95.4 (`modernization/gates/scope-gate.md:6`). The as-is C4 set was reviewed over six rounds (best score 94) and "the gate was never reached"; the last finding (`05-tech-stack.md:87`, Node engine citation) was corrected after round 6 and not re-reviewed (`modernization/gates/scope-gate.md:8`). The repository owner accepted the whole E1 package in chat on 2026-12-14 and asked to continue; that acceptance is not a signature.

[ASSUMPTION] A-1: the E1 package is treated as the authoritative description of the legacy although no gate is signed and the C4 as-is set was not re-reviewed after its final corrections. If a person amends E1, sections 4 to 9 must be re-checked.

### Constraints

| Constraint | Class |
|---|---|
| No database dependency without a decision recorded (ADR-005 is that record for "none") | Confirmed fact (`AGENTS.md`, "Coding conventions") |
| Scope is full: 14 features, no module dropped; dead items X1 to X7 are not catalogued | Confirmed fact (`modernization/specify/scope-decision.md`) |
| Test seams T1 to T3 (`PartService#reserve/3`, `Job#setStatus/1`, the one-argument `PartService` constructor) are not features but baseline tests call them, so the target keeps them | Confirmed fact for the exclusion (`modernization/specify/functional-requirements.md`, "Not catalogued"); Target intention for keeping them |
| No performance, availability or capacity number exists in the sources; none is invented here | Confirmed fact (`modernization/scan/nfr-baseline.md`, NEEDS-EVIDENCE rows) |

## 3. Target Context and Boundaries

### Actors and externals

| Element | Role | Class |
|---|---|---|
| Dispatcher | uses the `Web Frontend` in a browser | Confirmed fact (`modernization/document/c4-as-is/03-containers.md`, container diagram) |
| MCP host / AI model client | launches the `MCP Server` over stdio; which hosts exist is outside the subject | Confirmed fact for the stdio edge (`mcp-server/src/index.ts:17`); NEEDS-EVIDENCE for which hosts |
| External services, database, queue, scheduler, outbound HTTP from the backend | none | Confirmed fact (Not found in source code; searched `WebSocket|EventSource|@Scheduled|RestTemplate|WebClient|HttpURLConnection|amqp|kafka`, `modernization/document/c4-as-is/03-containers.md`, "Inter-container protocols") |

### Boundary

[Target intention] The system boundary is the three runtime containers plus the in-process `In-Memory Store`. Everything that survives conversion is a legacy integration: browser to `Web Frontend`, `Web Frontend` to `Backend API` over HTTP/JSON, `MCP Server` to `Backend API` over HTTP/JSON, MCP host to `MCP Server` over stdio. The only new element is `Parity Harness`, test tooling that is not part of the runtime and is argued in ADR-014.

### Where the boundaries sit, and why

| Evidence | Reading | Class |
|---|---|---|
| Inter-container edges are 9 HTTP edges from the Angular services to the controllers plus the MCP-to-backend calls, against 76 `service` to `model`, 44 `service` to `dto`, 30 `controller` to `dto`, 26 `data` to `model`, 25 `service` to `data` and 22 `controller` to `service` edges inside the backend (`node scripts/re/graph-query.mjs coupling`, 2026-12-14; `modernization/analyse/code-graph.md`, "Modules and coupling") | The weakest coupling is the HTTP contract, so the existing container cuts are the right cuts. | Confirmed fact |
| `MockDataStore` is the shared kernel: six inbound edges, highest-fan-in domain class, injected into `TechnicianAvailabilityService`, `JobBoardService`, `PartService` and `DefaultReservationCritic` (`modernization/analyse/context-map.md`, "Shared kernel") | A split of the backend by bounded context would cut through a shared store and a read of job status inside the reservation lock (`backend/src/main/java/com/serviceforge/service/PartService.java:111-116`, `backend/src/main/java/com/serviceforge/service/PartService.java:330-331`). The backend stays one container (ADR-001). | Confirmed fact for the edges; Target intention for the conclusion |
| God nodes: `ApiError` 26, `InvalidBookingException` 15, `MockDataStore` 6, `Part` 5, `PartService` 5 (`node scripts/re/graph-query.mjs god-nodes`) | `ApiError` is a leaf DTO whose degree measures duplicated error mapping, not domain coupling (`modernization/analyse/code-graph.md`). It is a reason to keep one error shape across all routes, not a reason to split. | Confirmed fact |
| `DispatchController` serves three contexts (job board, availability, parts and reservations) (`modernization/analyse/context-map.md`, "Leaks and gaps") | [Target intention] The four controllers are kept as they are so the route table is unchanged (G-5). Moving routes between controllers is allowed at design time only if the `Parity Harness` stays green. | Confirmed fact for the leak |
| Module scores (`node scripts/re/module-scores.mjs`): `com.serviceforge.service` coupling 5, complexity 5, compliance 5; `mcp-server/src` complexity 5 | The two hardest modules are `PartService` and the MCP gateway. They get the strictest parity proof (ADR-006, ADR-014). | Confirmed fact |

## 4. Target Containers

[Target intention] Names in this section are canonical. `c4-target-state.md` and `adr-log.md` use them verbatim. All commands are run from the repository root. Lint and scan commands are new: the legacy has no lint script and no scan in any build (`modernization/document/c4-as-is/08-cicd.md`, "Release, deployment and environments"; `modernization/document/c4-as-is/05-tech-stack.md`, Angular section), so each lint and scan command below is a Target intention and `[ASSUMPTION]` for its exact rule set (A-6).

### 4.1 Backend API

| Field | Content |
|---|---|
| Responsibility | Serves the 15 REST routes (`GET /api/technicians`, `GET /api/technicians/{id}`, `GET /api/technicians/{id}/jobs`, `POST /api/jobs`, `GET /api/jobs`, `GET /api/technicians/{id}/availability`, `GET /api/parts`, `GET /api/parts/low-stock`, `GET /api/parts/{sku}`, `POST /api/parts/{sku}/reservations`, `GET /api/reservations`, `DELETE /api/reservations/{id}`, `POST /api/jobs/{jobId}/reservations`, `POST /api/reservations/{id}/confirm`, `POST /api/reservations/{id}/release`) with their rules, status codes and `ApiError` bodies. [Confirmed fact] the 15-route table is in `modernization/analyse/code-graph.md`, "Entry points". |
| Components | `TechnicianController`, `JobController`, `DispatchController`, `ReservationController`, `TechnicianAvailabilityService`, `JobBoardService`, `PartService`, `DefaultReservationCritic`, `ServiceForgeApplication` (start-up and CORS), `MockDataStore`. Legacy class names are kept so that the baseline tests, which name them, port unchanged. |
| Owned data | `In-Memory Store` (4.5) |
| Technology | Java 21, Spring Boot 3.x on the parent BOM, Maven, `spring-boot-starter-web`, `spring-boot-starter-validation`, `spring-boot-starter-test`. Rationale: the user fixed Java 21, the 3.x line and Maven; the legacy already uses exactly these starters (`backend/pom.xml:24-38`). Exact Spring Boot version: open, A-5. [Target intention] |
| Port | 8080 (NFR-11) |
| Build | `mvn -B -f backend/pom.xml -DskipTests package` |
| Lint | `mvn -B -f backend/pom.xml checkstyle:check` (plugin added by the build stage; rule set open, A-6) |
| Test | `mvn -B -f backend/pom.xml test` (the 127 baseline JUnit tests, ported unchanged, plus new target tests) |
| Scan | `mvn -B -f backend/pom.xml org.owasp:dependency-check-maven:check` (ADR-016) |
| Run | `mvn -f backend/pom.xml spring-boot:run` |

### 4.2 Web Frontend

| Field | Content |
|---|---|
| Responsibility | The three routed screens and the shell of F-1, F-2, F-4, F-5, F-6, F-8, F-9, F-10, F-12, F-13, rebuilt in React with the same texts, states and reload points. Routes: empty path is the dashboard, `job-board`, `how-it-works`, any other path redirects to the dashboard, hash routing (AC-12.5). |
| Components | `AppShell`, `DashboardPage`, `TechnicianCalendar`, `PartsReservation`, `JobBoardPage`, `HowItWorksPage`, `ApiClient` (the only place that calls HTTP) |
| Owned data | none; per-component view state only (`modernization/document/c4-as-is/03-containers.md`, "Angular frontend"). [Confirmed fact] for the legacy, [Target intention] for the target. |
| Technology | React, TypeScript (strict), Vite, a hash router, Vitest with React Testing Library and jsdom. Rationale: React, TypeScript and Vite are the user's preference; hash routing is AC-12.5; the test tools are the usual pairing for Vite and are a Target intention, not a preference (A-7). |
| Port | the dev server is pinned to 4200 with a strict port so the backend CORS literal stays valid (ADR-009) |
| Build | `npm --prefix frontend run build` (type-check then `vite build`) |
| Lint | `npm --prefix frontend run lint` (ESLint with the TypeScript rules; rule set open, A-6) |
| Test | `npm --prefix frontend test` (Vitest, single run) |
| Scan | `npm --prefix frontend audit --audit-level=high` (ADR-016) |
| Run | `npm --prefix frontend start` |
| API base | `http://localhost:8080/api`, a build-time constant as in the legacy (`frontend/src/environments/environment.ts:3`; AC-12.1) |

### 4.3 MCP Server

| Field | Content |
|---|---|
| Responsibility | The `serviceforge-dispatch` gateway: six tools over stdio, scope (`read` default, `dispatch` for the two write tools), explicit confirmation, call budget, output cleaning, 5000 ms backend timeout (F-11; NFR-02 to NFR-06, NFR-30). [Confirmed fact] `modernization/specify/functional-requirements.md`, F-11. |
| Components | `index.ts`, `server.ts`, `client.ts`, `scope.ts`, `confirm.ts`, `budget.ts`, `sanitize.ts` |
| Owned data | none persisted; a process-local call budget (AC-11.4) |
| Technology | Node ES-module TypeScript, MCP SDK and zod at upgraded versions, `tsc` build, Node built-in `node --test`. Rationale: the user said keep the Node server with upgraded dependencies; the 36 baseline tests run on `node --test` and so stay valid. Versions open (A-5); the Node runtime line is open (A-8), the legacy declares no `engines` (`modernization/document/c4-as-is/05-tech-stack.md`, MCP server). |
| Build | `npm --prefix mcp-server run build` |
| Lint | `npm --prefix mcp-server run lint` (ESLint, to be added; rule set open, A-6) |
| Test | `npm --prefix mcp-server test` (builds, then `node --test` over the five compiled test files: 36 baseline tests) |
| Scan | `npm --prefix mcp-server audit --audit-level=high` (ADR-016) |
| Run | `npm --prefix mcp-server start`, with `SERVICEFORGE_BASE_URL`, `SERVICEFORGE_SCOPE`, `MAX_CALLS` as before |
| Contract pins | server name "serviceforge-dispatch" and version "0.1.0" (AC-11.1) stay unchanged even though the dependencies move |

### 4.4 Parity Harness (test tooling, not a runtime container)

| Field | Content |
|---|---|
| Responsibility | Prove 1:1 behaviour: replay one request script (all 15 routes, every documented status and body, the gap scenarios of `modernization/document/test-baseline/gap-scenarios.md`) against the legacy built from tag `legacy-frozen-v1` and against the target, and diff status, headers that matter, and bodies. Also runs the ported baseline suites. New scope, argued in ADR-014. |
| Owned data | recorded legacy responses (captured, not invented) |
| Technology | Node script, so it can drive both a Java and a Node process without a Java dependency. [Target intention] |
| Build | none (plain scripts) |
| Lint | none: the harness is lint-exempt test tooling (plain scripts, no build, not shipped in any runtime container, no lint config exists for it in the legacy). [ASSUMPTION] A-14 |
| Test | `node --test parity/` (the harness checks itself against a recorded legacy run) |
| Run | `node parity/run.mjs --legacy <base-url> --target <base-url>` |

[ASSUMPTION] The folder name `parity/` and the script names are placeholders to be fixed by the planner (S2); the contract is the behaviour, not the path.

### 4.5 In-Memory Store (owned data of Backend API)

| Field | Content |
|---|---|
| Responsibility | Holds technicians, jobs and parts in `MockDataStore` and the reservation list plus remembered-request map inside `PartService`, seeded at start (3 technicians, 3 jobs dated today, 5 parts). All lost on restart. [Confirmed fact] `backend/src/main/java/com/serviceforge/data/MockDataStore.java:19-21`, `backend/src/main/java/com/serviceforge/data/MockDataStore.java:32-53`, `backend/src/main/java/com/serviceforge/service/PartService.java:39-43`. |
| Technology | Plain Java collections in the `Backend API` process; no database, no cache (ADR-005). |
| Commands | none of its own; built, linted and tested with `Backend API` |

## 5. Cross-Cutting Concerns

[Confirmed fact] Inherited findings come from `modernization/scan/cve-sast-secrets-report.md`. Each is addressed by a decision, not carried as a neutral note. Ids SEC-n are assigned here to the report's rows and bullets.

| Id | Inherited finding (report section) | Decision | ADR | Class |
|---|---|---|---|---|
| SEC-1 | Dependency CVEs, `frontend`: npm audit did not complete; the zero is not a clean bill ("Dependency CVEs", "Not Scanned") | The Angular dependency tree disappears. The new `frontend` runs `npm audit` in its build and a high or critical finding fails the build. The first run is a required step before any Web Frontend work is accepted. | ADR-016 | Target intention |
| SEC-2 | Dependency CVEs, `mcp-server`: npm audit did not complete | Upgrade SDK, zod, TypeScript and `@types/node`, then run `npm audit` in the build with the same failure rule. | ADR-004, ADR-016 | Target intention |
| SEC-3 | Dependency CVEs, Maven: no scanner installed; parent BOM not resolved ("Not Scanned") | Moving to a newer Spring Boot 3.x parent is itself a response. OWASP Dependency-Check runs in the build; transitive dependencies are resolved by that run, not assumed. | ADR-002, ADR-016 | Target intention |
| SEC-4 | No authentication or authorisation on the write routes (SAST lead 1; `modernization/analyse/context-map.md`, lead 1 CONFIRMED) | Replicated, not silently: the system stays unauthenticated and must only run on a trusted local network. A person decides whether to add authentication; that is new scope. | ADR-008 | Target intention |
| SEC-5 | CORS literal origin, property never read, five methods ("SAST findings", second bullet) | Replicated: literal origin `http://localhost:4200`, five methods, dev server pinned to 4200. The unused property is not carried. | ADR-009 | Target intention |
| SEC-6 | Error message for a non-numeric reservation id echoes the supplied path text (`backend/src/main/java/com/serviceforge/controller/DispatchController.java:168`) | Replicated because AC-9.2 pins the message "reservation id must be a number, got '{id}'". It is JSON, and React escapes text by default; the MCP server caps error text and flags instruction-like strings (NFR-06, NFR-30). No `dangerouslySetInnerHTML` is allowed in `Web Frontend` (lint rule). | none (decision recorded in this row) | Target intention |
| SEC-7 | `notes` and `user` stored and returned as free text with length limits only | Replicated; limits unchanged (100 and 500 characters). Exposure is decided in ADR-010; log exclusion in ADR-017. | ADR-010, ADR-017 | Target intention |
| SEC-8 | Secrets: 0 findings; settings are `SERVICEFORGE_BASE_URL`, `SERVICEFORGE_SCOPE`, `MAX_CALLS`, none a secret ("Secrets") | No secret is introduced. Configuration stays in environment variables and committed property files that hold no credential. Guardrail G-3 applies. | none needed | Target intention |
| SEC-9 | PII patterns: 24 `customerName` hits and 3 card-number false positives that are SVG coordinates ("PII patterns") | The four flows are designed in section 7. The three SVG hits are static guide-page drawings and are carried unchanged into `HowItWorksPage`; they are not data. | ADR-017 | Confirmed fact for the false positives; Target intention for the design |
| SEC-10 | Not scanned: transitive Maven dependencies, semantic SAST, container images and infrastructure as code, `.mcp.json` and `.github/` outside the subject ("Not Scanned") | Transitive and semantic scanning are added by ADR-016. Container images and infrastructure as code do not exist and none is designed (no deployment target was supplied, NFR-23). `.mcp.json` and `.github/` are factory files outside the subject and out of this design. | ADR-016 | Target intention |

### Other cross-cutting topics

| Topic | Design | Class |
|---|---|---|
| Security | No authentication, no roles: the legacy has none (`modernization/analyse/context-map.md`, lead 1; AC-12.8). The MCP server keeps its own scope, confirmation and sanitising controls (NFR-30). Reservation `user` stays a free-text field, and the sku route keeps the fixed value "api" (AC-6.1). | Confirmed fact for the legacy; Target intention for keeping it |
| Observability | `Backend API` gains SLF4J logging of start-up and unexpected errors, with no personal data and no new endpoint (ADR-017). `MCP Server` keeps stderr diagnostics (its start-up line and the 80 percent warning, AC-11.3, AC-11.8). No metrics, tracing or actuator in iteration 1. | Target intention |
| Error handling | Every error body is an `ApiError` with one `message`; 400 invalid input, 404 unknown id, 409 conflict, 503 critic unavailable (NFR-29). The four controller-local handlers and the per-method try/catch mapping are kept by default; consolidating them is allowed only if the `Parity Harness` stays green. Framework-produced bodies (AC-1.3, AC-2.2, AC-3.3, AC-10.2) are captured from the legacy first and pinned (ADR-015). | Confirmed fact for NFR-29; Target intention for the rest |
| Configuration | `Backend API`: `application.properties` holds name and port 8080; the CORS origin stays a literal (ADR-009). `MCP Server`: three environment variables with the same defaults. `Web Frontend`: a build-time API base constant. No profiles or environments are added (NFR-23 is NEEDS-EVIDENCE). | Confirmed fact for the legacy values; Target intention |
| Versioning | Backend artifact `com.serviceforge:serviceforge-backend:0.1.0` and MCP server version "0.1.0" are unchanged. Lock files: `frontend/package-lock.json`, `mcp-server/package-lock.json`; Maven uses the parent BOM, and the Maven wrapper is not added (the legacy has none, `modernization/document/c4-as-is/05-tech-stack.md`). Guardrail G-5. | Confirmed fact for the legacy; Target intention |
| Concurrency | Reservation operations run under one in-process lock; job booking does not (ADR-006, ADR-007). The backend is single-instance by construction. | Confirmed fact (NFR-25, NFR-26) |

## 6. NFR Budgets

[Target intention] Budgets are allocated per component, not system-wide. Every entry of `modernization/scan/nfr-baseline.md` is a row. A value found in the legacy is carried as an equality. Where the baseline says NEEDS-EVIDENCE the marker stays and the budget is relative to a legacy measurement that the `Parity Harness` must take before any number is written. No latency, throughput or availability number appears in this section because the baseline holds none.

| Id | Attribute | Baseline value or marker | Component that owns the budget | Target budget | Class |
|---|---|---|---|---|---|
| NFR-01 | Travel buffer between a technician's jobs | 45 minutes (`backend/src/main/java/com/serviceforge/service/TechnicianAvailabilityService.java:30`) | `TechnicianAvailabilityService` in `Backend API` | Equal to the baseline value, two-sided formula unchanged (AC-2.9); pinned by baseline test `r28_featureOneModelsStatusBufferAndBookingResponseAreUnchanged` | Target intention |
| NFR-02 | MCP backend call timeout | 5000 ms (`mcp-server/src/client.ts:5`) | `client.ts` in `MCP Server` | Equal to the baseline value | Target intention |
| NFR-03 | MCP default call budget per session | 100 calls (`mcp-server/src/budget.ts:8`) | `budget.ts` in `MCP Server` | Equal to the baseline value | Target intention |
| NFR-04 | MCP identical-failure retry cap | 3 (`mcp-server/src/budget.ts:9`) | `budget.ts` in `MCP Server` | Equal to the baseline value | Target intention |
| NFR-05 | MCP budget soft warning | at 80 percent of the budget (`mcp-server/src/budget.ts:49`) | `budget.ts` in `MCP Server` | Equal to the baseline value | Target intention |
| NFR-06 | MCP error text cap | 300 characters (`mcp-server/src/sanitize.ts:11`) | `sanitize.ts` in `MCP Server` | Equal to the baseline value | Target intention |
| NFR-07 | Maximum length of `requestId` and `user` | 100 characters each (`backend/src/main/java/com/serviceforge/service/PartService.java:275`) | `PartService` in `Backend API` | Equal to the baseline value; pinned by `sec33_requestIdAndUserOverLimitAre400AndExactlyAtLimitIsAccepted` | Target intention |
| NFR-08 | Maximum length of `notes` | 500 characters (`backend/src/main/java/com/serviceforge/service/PartService.java:294-296`) | `PartService` in `Backend API` | Equal to the baseline value; pinned by `r26_notesAreStoredAsTextAndOver500CharactersIs400` | Target intention |
| NFR-09 | Minimum reservation quantity | 1 (`backend/src/main/java/com/serviceforge/service/PartService.java:106-108`) | `PartService` in `Backend API` | Equal to the baseline value | Target intention |
| NFR-10 | Low-stock threshold range | 0 to 2147483647 (`backend/src/main/java/com/serviceforge/controller/DispatchController.java:104-113`) | `DispatchController` in `Backend API` | Equal to the baseline value; the 400 message does not echo the input | Target intention |
| NFR-11 | Backend listen port | 8080 (`backend/src/main/resources/application.properties:2`) | `Backend API` | Equal to the baseline value | Target intention |
| NFR-12 | Response-time or latency target | NEEDS-EVIDENCE: not found in the legacy | `Backend API` | NEEDS-EVIDENCE. Relative budget: no slower than the legacy measurement for the same request script, to be measured first by the `Parity Harness` on one machine; no number is set here | Target intention |
| NFR-13 | Throughput or concurrent-user target | NEEDS-EVIDENCE: not found in the legacy | `Backend API` | NEEDS-EVIDENCE. Relative budget: no lower than the legacy measurement under the same script; measure first. The ported concurrent tests (ten parallel holds, eight parallel two-part requests) must pass unchanged | Target intention |
| NFR-14 | Availability target | NEEDS-EVIDENCE: not found; "availability" in the code means technician or stock availability | `Backend API`, `MCP Server` | NEEDS-EVIDENCE. Relative budget: no worse than the legacy, which is one local process per container with no target; no availability figure is set | Target intention |
| NFR-15 | RPO and RTO, backup | NEEDS-EVIDENCE: no persistent store exists | `In-Memory Store` | NEEDS-EVIDENCE. Relative budget: unchanged from the legacy, state is re-seeded at every start and nothing is backed up | Target intention |
| NFR-16 | Data volume and growth | NEEDS-EVIDENCE: seed is 3 technicians, 3 jobs, 5 parts, no size target | `In-Memory Store` | NEEDS-EVIDENCE. Relative budget: hold at least the legacy seed and behave no worse than the legacy as rows grow; the remembered-request map and reservation list have no expiry or bound, as in the legacy (ADR-013) | Target intention |
| NFR-17 | Backend request timeout and client retry | NEEDS-EVIDENCE: the only timeout is the MCP client's | `Backend API`, `Web Frontend` | NEEDS-EVIDENCE. Relative budget: no new timeout and no new retry in `Backend API` or `Web Frontend`; the MCP client timeout is the only one, as in the legacy | Target intention |
| NFR-18 | Pagination or result-size limits | NEEDS-EVIDENCE: job and reservation lists return every row | `Backend API` | NEEDS-EVIDENCE. Relative budget: lists keep returning every row; adding pagination would change the contract (AC-4.1, AC-10.1) and needs a decision | Target intention |
| NFR-19 | Authentication, authorisation, rate limiting | NEEDS-EVIDENCE: none found | `Backend API` | NEEDS-EVIDENCE. Relative budget: unchanged from the legacy, none; see ADR-008 and section 8 C-4 | Target intention |
| NFR-20 | Logging, metrics, tracing, audit | NEEDS-EVIDENCE: none in the backend; stderr diagnostics in the MCP server | `Backend API`, `MCP Server` | NEEDS-EVIDENCE. Relative budget: at least the legacy diagnostics; added backend logging excludes personal data and adds no endpoint (ADR-017); no metric or trace target is set | Target intention |
| NFR-21 | Browser and device support, accessibility target | NEEDS-EVIDENCE: no target; one `aria-labelledby` exists | `Web Frontend` | NEEDS-EVIDENCE. Relative budget: no less accessible than the legacy screens; the job board keeps its labelled controls and scoped headers | Target intention |
| NFR-22 | Test coverage threshold | NEEDS-EVIDENCE: a reporter is declared but no threshold | `Backend API`, `Web Frontend`, `MCP Server` | NEEDS-EVIDENCE. Relative budget: the 163 baseline tests pass unchanged and coverage is not lower than the legacy suite, which was not measured; no percentage is set | Target intention |
| NFR-23 | Deployment, scaling, environments | NEEDS-EVIDENCE: no Dockerfile, compose or CI file in the subject; API base is localhost | all three containers | NEEDS-EVIDENCE. Relative budget: local processes as in the legacy; no hosting, container image or environment is designed because none was supplied | Target intention |
| NFR-24 | All state in memory, lost on restart | observed characteristic | `In-Memory Store` | Preserved (ADR-005) | Target intention |
| NFR-25 | Reservation operations under one in-process lock, single instance by construction | observed characteristic | `PartService` in `Backend API` | Preserved; the target stays single-instance, which forecloses horizontal scaling (ADR-006) | Target intention |
| NFR-26 | Job booking and job list unsynchronised | observed characteristic | `TechnicianAvailabilityService`, `MockDataStore` | Preserved by decision (ADR-007) | Target intention |
| NFR-27 | Available stock recomputed by scanning every reservation on each read | observed characteristic | `PartService` in `Backend API` | Preserved; no cache is added | Target intention |
| NFR-28 | Job-scoped reserve idempotent by `requestId`, all-or-nothing, remembered requests never expired | observed characteristic | `PartService` in `Backend API` | Preserved (ADR-006, ADR-013) | Target intention |
| NFR-29 | Error contract 400, 404, 409, 503 with an `ApiError` `message` | observed characteristic | all four controllers in `Backend API` | Preserved; pinned by `r29_everyErrorStatusCarriesAnApiErrorBody` | Target intention |
| NFR-30 | MCP output redacted and injection-screened; write tools only in `dispatch` scope and need `confirmed: true` | observed characteristic | `sanitize.ts`, `scope.ts`, `confirm.ts` in `MCP Server` | Preserved; pinned by the 36 ported tests | Target intention |
| NFR-31 | CORS allows one origin and `/api/**` only | observed characteristic; the baseline text says four methods, the code lists five (`backend/src/main/java/com/serviceforge/ServiceForgeApplication.java:23`) | `ServiceForgeApplication` in `Backend API` | Preserved as the code has it: one origin, five methods; the baseline text is wrong on the count (section 8 C-5, ADR-009) | Target intention |
| NFR-32 | Job board validates the response shape and cancels an in-flight request | observed characteristic | `JobBoardPage` in `Web Frontend` | Preserved (AC-4.6, AC-4.7); in React an aborted fetch replaces the Angular cancellation | Target intention |

## 7. Compliance and Data

[Confirmed fact] Four flows come from `modernization/scan/compliance-map.md`. No regulation is asserted: the compliance map decides none ("Legal classification ... is not decided here"). Retention, consent, access and erasure rules are NEEDS-EVIDENCE in the legacy, so none is designed.

[ASSUMPTION] A-9: data residency. The sources hold no residency requirement and no region concept (`region` on a technician is a label only, AC-1.9). The target keeps all data in the memory of the host that runs `Backend API`. The MCP server passes cleaned output to the MCP host and the model, which sit outside the system boundary; where that model runs is NEEDS-EVIDENCE.

Isolation pattern (all four flows): process-memory isolation. Personal data lives only in the `Backend API` process, is not persisted, is not written to logs, and leaves it only through the documented HTTP responses and the MCP output filter. There is no multi-tenant separation in the legacy and none is added. [Target intention]

| Flow | Captured | Stored | Transmitted | Isolation and PII pattern | Test that will prove it (E2 S3 owns it) | Class |
|---|---|---|---|---|---|---|
| PII-01 `customerName` | `TechnicianCalendar` booking text input; `POST /api/jobs` with a not-blank check | `MockDataStore` jobs list in `In-Memory Store`, process memory only | 201 response, per-technician job list, job board rows, rendered in `TechnicianCalendar` and `JobBoardPage`; MCP `get_jobs` output through `sanitize.ts`, which leaves the name as is (company names, `mcp-server/src/sanitize.ts:7-8`) | Isolation: process memory only; excluded from logs (ADR-017); no field filtering in responses (replicated); the MCP choice to leave names unredacted is replicated and flagged for a person (C-4) | `pii-log-exclusion` (booking a job writes no log line containing the name); the sanitiser tests among the 36 baseline tests; a harness diff of `GET /api/jobs` | Confirmed fact for capture and flow (`modernization/scan/compliance-map.md`, PII-01); Target intention for the pattern |
| PII-02 technician `name` | not captured, seeded only (`backend/src/main/java/com/serviceforge/data/MockDataStore.java:32-34`) | `MockDataStore` technicians list | technician list and detail, `technicianName` on job board rows, inside the 409 conflict message, MCP `get_jobs` | Isolation: process memory only; the 409 text keeps the name because AC-2.7 pins it; excluded from logs | `pii-log-exclusion` (a 409 conflict logs no name); harness diff of the 409 message | Confirmed fact (PII-02); Target intention for the pattern |
| PII-03 reservation `user` | job-route request field only; the UI does not send it; the sku route stores "api" | reservation rows in `PartService` ledger inside `In-Memory Store` | 201 result and every serialised reservation, including `GET /api/reservations`; MCP `list_reservations` redacted for email, phone and card patterns only | Isolation: process memory only; the exposure on the list route is replicated (ADR-010); free text limited to 100 characters (NFR-07); excluded from logs | harness diff of `GET /api/reservations`; `sec33_requestIdAndUserOverLimitAre400AndExactlyAtLimitIsAccepted`; `pii-log-exclusion` | Confirmed fact (PII-03); Target intention for the pattern |
| PII-04 reservation `notes` | job-route request field only; no UI field | reservation rows in the `PartService` ledger | reserve result and lists, omitted when null; MCP output cleaned of email, card, phone and instruction-like text | Isolation: process memory only; the critic never reads notes, which keeps notes out of any decision (BR-23); excluded from logs; 500-character limit (NFR-08) | `xcheck_correctness_criticSourceNeverReadsNotes` and `r26_injectionNotesDoNotChangeAnOutOfStockOutcome` (baseline); the MCP sanitiser tests; `pii-log-exclusion` | Confirmed fact (PII-04); Target intention for the pattern |

[Target intention] Not designed, because the legacy holds none and none was supplied: encryption at rest, TLS between containers, retention periods, erasure, consent, audit trail. The legacy sends everything over plain HTTP on localhost; transport security is NEEDS-EVIDENCE.

## 8. Conflicts and Open Assumptions

### Conflicts surfaced (not resolved silently)

| Id | Conflict | Case | Resolution proposed | Who decides |
|---|---|---|---|---|
| C-1 | Guardrail G-4 (observability) versus the preference for 1:1 behaviour: the legacy has no backend logging (NFR-20) | G-4 is a generic soft default | The preference wins on the API surface: no actuator, no new route. G-4 wins for in-process log lines that change no response, and they carry no personal data (ADR-017). | person, at the gate |
| C-2 | Preference "Spring Boot 3.x line" versus fidelity: the legacy is 3.2.5 and framework-produced bodies (AC-1.3, AC-2.2, AC-3.3, AC-10.2 are NEEDS-EVIDENCE) may differ on a newer 3.x | preference versus fidelity | Capture the legacy bodies first, pin them in the target (ADR-015). If they cannot be matched, a person decides whether to accept the framework default. | person, if the harness shows a diff |
| C-3 | Preference "1:1 with the 118 ACs" versus AC-12.3, which fixes header badges "Java 17 · Spring Boot 3" and "Angular 17" that would be false in the target | preference versus a literal AC | Update only the stack-naming text (ADR-018). Every other word of the header stays. | person |
| C-4 | 1:1 fidelity versus known exposures: no authentication on six write routes, `user` and `notes` in the list, customer names unredacted in MCP output | preference versus an unspecified security expectation; no guideline exists to arbitrate | All replicated (ADR-008, ADR-010) and listed here so a person can decide to add authentication or filter fields. Either is new scope and changes AC-10.1 or AC-12.8. | person |
| C-5 | `nfr-baseline.md` NFR-31 says four CORS methods; the code lists five (`backend/src/main/java/com/serviceforge/ServiceForgeApplication.java:23`); `modernization/analyse/context-map.md` already notes the discrepancy | E1 documents disagree | The target follows the code (five). The baseline text is not edited by this agent. | person (correct the draft baseline) |
| C-6 | Vite's default dev port versus the backend CORS origin `http://localhost:4200` | tooling default versus a literal | Pin the Vite dev server to 4200 with a strict port (ADR-009). | none, resolved |
| C-7 | `modernization/README.md` says the NFR baseline and compliance map carry `Status: locked` and are in `locks.json`; the files carry `Status: draft` and no `locks.json` exists | gate record versus the files | Recorded as a provenance fact (section 2); the design proceeds on the orchestrator's instruction. | person |
| C-8 | Test seams T1 to T3 are not features and dead items X1 to X7 are not carried, yet baseline tests call the seams | catalog exclusion versus a locked baseline | Keep T1 to T3; drop X1 to X7 only after S3 confirms no baseline test calls them (A-10). | S3 |
| C-9 | Preference "1:1" versus the one fix proposed: the MCP tool text that tells the model to read a `technicianId` field the job rows lack (ADR-011) | E1 evidence says the text is wrong (AC-4.9) | Fix the text only; do not add the field to the row. | person to confirm |

### Open assumptions

| Id | Assumption | Where used |
|---|---|---|
| A-1 | The E1 package is authoritative although no gate is signed and the as-is C4 set was not re-reviewed after its last corrections | whole design |
| A-2 | The five generic guardrails stand in for enterprise guidelines | `guardrails.md`, section 5 |
| A-3 | No hosting, region or environment is required beyond local processes | section 4, NFR-23 |
| A-4 | The deliverable is the same three folders (`backend/`, `frontend/`, `mcp-server/`) with the Angular code replaced in place at `frontend/`; the legacy remains available at tag `legacy-frozen-v1` | section 4 |
| A-5 | Exact versions of Spring Boot (a 3.x release supported on Java 21), React, Vite, the MCP SDK, zod and Node are chosen at build time, pinned in the lock files or parent BOM, and recorded; none is set here | sections 4, 5 |
| A-6 | Lint and scan rule sets (Checkstyle, ESLint, the failure threshold of the audits) are chosen by the build stage; the legacy has none | section 4 |
| A-7 | Vitest with React Testing Library is an acceptable test stack; the user named no UI test tool, and the 13 Karma specs are not ported as a baseline | section 4.2 |
| A-8 | The Node runtime line is a current LTS; the legacy declares none | section 4.3 |
| A-9 | Data residency is the host of `Backend API`; the MCP host and model location is NEEDS-EVIDENCE | section 7 |
| A-10 | No baseline test calls dead items X1 to X7; S3 verifies before deletion | C-8 |
| A-11 | The response bodies of the framework-produced cases can be captured by running the legacy (the build and run were not performed in E1) | ADR-015 |
| A-12 | Concurrent booking behaviour of the legacy is unknown (NEEDS-EVIDENCE, not run); replicating it is only as safe as the legacy | ADR-007 |
| A-13 | Upgraded MCP SDK and zod produce the same tool-schema rejection text as the legacy; E1 left this NEEDS-EVIDENCE (AC-3.4) | ADR-004 |
| A-14 | The Parity Harness needs no lint step; if the planner adds one, its config lives in `parity/` with its own `package.json` and the scan command is `npm --prefix parity audit` | section 4.4 |

## 9. Traceability and Classification

### (a) Feature coverage

| Feature | Business name | ACs | Target container and components | Notes |
|---|---|---|---|---|
| F-1 | Browse technicians and their scheduled jobs | AC-1.1 to AC-1.9 | `Backend API` (`TechnicianController`, `MockDataStore`); `Web Frontend` (`TechnicianCalendar`, `ApiClient`) | AC-1.8 "no error handling on load" is replicated (a failed load shows nothing) |
| F-2 | Book a job for a technician | AC-2.1 to AC-2.10 | `Backend API` (`JobController`, `TechnicianAvailabilityService`); `Web Frontend` (`TechnicianCalendar`) | AC-2.10 no lock: ADR-007 |
| F-3 | Check whether a technician is free | AC-3.1 to AC-3.8 | `Backend API` (`DispatchController`, `TechnicianAvailabilityService`); `MCP Server` (`server.ts`) | no screen calls it (AC-3.5), none is added |
| F-4 | Review all jobs on the job board | AC-4.1 to AC-4.9 | `Backend API` (`DispatchController`, `JobBoardService`); `Web Frontend` (`JobBoardPage`); `MCP Server` (`server.ts`) | AC-4.9 tool text: ADR-011 |
| F-5 | Check parts stock and low stock | AC-5.1 to AC-5.9 | `Backend API` (`DispatchController`, `PartService`); `Web Frontend` (`PartsReservation`); `MCP Server` | low-stock has no screen caller, none is added |
| F-6 | Hold one part for a job | AC-6.1 to AC-6.10 | `Backend API` (`DispatchController`, `PartService`); `Web Frontend` (`PartsReservation`); `MCP Server` (`confirm.ts`, `scope.ts`) | |
| F-7 | Hold several parts for a job in one request | AC-7.1 to AC-7.9 | `Backend API` (`ReservationController`, `PartService`) | API only; idempotency memory: ADR-013 |
| F-8 | Confirm a held reservation | AC-8.1 to AC-8.8 | `Backend API` (`ReservationController`, `PartService`, `DefaultReservationCritic`); `Web Frontend` (`PartsReservation`) | "Confirmed" text after rejection: ADR-012 |
| F-9 | Give reserved stock back | AC-9.1 to AC-9.8 | `Backend API` (`DispatchController`, `ReservationController`, `PartService`); `Web Frontend` (`PartsReservation`); `MCP Server` | two release routes both kept |
| F-10 | Review active reservations | AC-10.1 to AC-10.6 | `Backend API` (`DispatchController`, `PartService`); `Web Frontend` (`PartsReservation`); `MCP Server` | `user` and `notes` exposure: ADR-010 |
| F-11 | Let an AI dispatcher assistant work within guardrails | AC-11.1 to AC-11.10 | `MCP Server` (all seven modules) | ADR-004 |
| F-12 | Navigate the application | AC-12.1 to AC-12.8 | `Web Frontend` (`AppShell`, `DashboardPage`) | AC-12.3 badge text: ADR-018 |
| F-13 | Read the in-app guide | AC-13.1 to AC-13.8 | `Web Frontend` (`HowItWorksPage`) | text naming the legacy stack: ADR-018; screenshots carried as assets |
| F-14 | Start the service with demo data and browser access | AC-14.1 to AC-14.6 | `Backend API` (`ServiceForgeApplication`, `MockDataStore`) | CORS: ADR-009 |

[Confirmed fact] 14 features and 118 ACs are in `modernization/specify/functional-requirements.md`; 57 are exercised by a baseline test and 61 are not (`modernization/document/test-baseline/gap-scenarios.md`). The 61 are the target's new tests, not part of the lock until a person approves them.

### (b) Claims by classification

Counted by text search of the three tag names (`grep -c`, lines containing the tag, including this table's header; a text count, not a claim-by-claim audit; the word ASSUMPTION also appears in headings and explanatory sentences, and a row tagged with two classes counts once for each).

| File | Confirmed fact | Target intention | ASSUMPTION |
|---|---|---|---|
| `target-architecture.md` | 49 | 68 | 10 |
| `c4-target-state.md` | 45 | 12 | 3 |
| `adr-log.md` | not counted per claim; 18 ADRs, each classified Target intention | 18 | open assumptions cited as A-n |

Open assumptions are A-1 to A-14 in section 8. No assumption is labelled a Confirmed fact.
