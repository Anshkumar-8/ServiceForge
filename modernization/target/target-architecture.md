# Target architecture

Status: draft (agent-written, not approved; see `modernization/gates/target-gate.md`)

Tags: **[Confirmed fact]** cited to code or a document · **[Target intention]** a to-be decision · **[ASSUMPTION]** a gap, carried to §8.

## 1. Purpose and Summary

- [Target intention] Rebuild ServiceForge on Java 21, React + TypeScript and Node 22, with function and the REST contract unchanged (UP-01, UP-02).
- [Confirmed fact] Today the system is three parts: a Spring Boot 3.2.5 / Java 17 backend (`backend/pom.xml:10`, `backend/pom.xml:21`), an Angular ^17.3 frontend (`frontend/package.json:14`) and a Node/TypeScript MCP server (`mcp-server/package.json:13-14`).
- [Confirmed fact] All state is in memory and resets on restart. `MockDataStore` seeds 3 technicians, 3 jobs and 5 parts at startup (`backend/src/main/java/com/serviceforge/data/MockDataStore.java`).
- [Target intention] Add what is missing for operation: structured logging, a health endpoint, configurable CORS, security headers, container images, CI gates.
- [Target intention] Close the known defects that need no contract change (unsynchronized `bookJob`, unused CORS property, unpinned toolchain).

## 2. Scope and Constraints

Provenance: inventory of the three source trees on this branch; feature specs in `pipeline/features/feature-1…5`; decisions in `pipeline/decisions/`.

Constraints are in `target/user-preferences.md` (UP-01…UP-08).

| Source tree | Size | Tag |
|---|---|---|
| backend main Java | ~1,496 lines, 27 files | [Confirmed fact] inventory count |
| frontend `src/app` | ~1,290 lines | [Confirmed fact] inventory count |
| mcp-server `src` | ~811 lines incl. ~375 test lines | [Confirmed fact] inventory count |

Out of scope:
- [Target intention] A database, authentication, multi-instance operation, reservation expiry. Each needs its own decision (ADR-006, ADR-007).
- [Target intention] Any new product feature.

## 3. Target Context and Boundaries

| Element | Role | Tag |
|---|---|---|
| Dispatcher / customer-service user | Uses the SPA in a browser | [Confirmed fact] `frontend/src/app` screens |
| AI assistant (MCP client) | Calls the MCP server over stdio | [Confirmed fact] `mcp-server/src/index.ts` |
| Backend API | Owns all data and rules | [Target intention] one deployable |
| Frontend SPA | Browser UI over the REST API | [Target intention] React |
| Dispatcher MCP Server | Adapter from MCP tools to the REST API | [Target intention] Node 22 |
| Host / registry | Runs containers | [ASSUMPTION] A-4 |

## 4. Target Containers

| Container | Responsibility | Owned data | Technology and rationale | Build | Lint | Test |
|---|---|---|---|---|---|---|
| Backend API | REST API, booking and reservation rules | In-memory technicians, jobs, parts, reservations | Java 21, Spring Boot 3.x, Maven. Current LTS, same model as legacy (ADR-002) | `mvn -B package` | Checkstyle or Spotless (NEEDS-EVIDENCE: pick one) | `mvn test` |
| Frontend SPA | Screens: dashboard, job board, how-it-works | none | React, TypeScript, Vite (ADR-004) | `npm run build` | ESLint | Vitest |
| Dispatcher MCP Server | MCP tools over the REST API, with guardrails | none | Node 22, TypeScript, `zod` upgraded (ADR-005, ADR-010) | `npm run build` | ESLint | `node --test` |

### Production static serving

- [ASSUMPTION] A-2: the SPA is served by a static server in its own image. Legacy has no production serving at all; the API base URL is hardcoded to `http://localhost:8080/api` (`frontend/src/environments/environment.ts`).
- [Target intention] The API base URL becomes build-time configuration.

### Components

| Component | Responsibility | Legacy counterpart |
|---|---|---|
| `model`, `dto` | Entities, enums, request/response shapes | `backend/.../model`, `backend/.../dto` |
| `MockDataStore` | In-memory store, one lock, immutable snapshots | `backend/.../data/MockDataStore.java` |
| `PartService` + critic | Reserve, confirm, release, idempotency | `backend/.../service/PartService.java` |
| `TechnicianAvailabilityService`, `JobBoardService` | 45-minute buffer, booking, job board | `backend/.../service/` |
| Controllers + `ApiErrorAdvice` | Routes and one error mapper | four controllers with per-controller handlers |
| App root + config | CORS, health, logging | `ServiceForgeApplication.java` |
| SPA shell, services, models | Routing, HTTP calls | `frontend/src/app/{services,models}` |
| Calendar, parts, job-board screens | Stateful screens | `frontend/src/app/*component*` |
| MCP `server`, `client`, guardrails | Tools, backend client, budget/confirm/sanitize/scope | `mcp-server/src/*.ts` |

## 5. Cross-Cutting Concerns

### Inherited security findings

| Finding | Decision | Tag | ADR |
|---|---|---|---|
| No authentication; `user` is caller-claimed; any caller may release any reservation | Keep 1:1, flag as a risk for a person | [Confirmed fact] `pipeline/features/feature-3-release-reservation.md` (A5); [Target intention] | ADR-007 |
| `zod` 3.25.76 pinned (v4 is current); SDK pinned at 1.32.2 | Upgrade, re-prove tool schemas | [Confirmed fact] `mcp-server/package.json:13-14` | ADR-010 |
| Spring Boot 3.2.5 is behind the supported line | Move to the current 3.x line | [Confirmed fact] `backend/pom.xml:10` | ADR-002 |
| Angular 17 toolchain; Karma/Jasmine deprecated | Replaced by React toolchain | [Confirmed fact] `frontend/package.json` | ADR-004 |
| Maven dependencies never scanned | Add a dependency-audit gate | NEEDS-EVIDENCE: no scan exists | ADR-010 |
| `notes` field is stored text, never read by rules | Preserve (notes are data) | [Confirmed fact] `pipeline/rules/job-notes-injection-guardrail.md` | ADR-007 |

### Other cross-cutting

| Concern | Decision | Tag | ADR |
|---|---|---|---|
| Error mapping is per-controller; `@Valid` failures on `POST /api/jobs` return Spring's default body | One `ApiErrorAdvice`; legacy body shape kept until a human decides (C-1) | [Confirmed fact] inventory; [Target intention] | ADR-008 |
| Logging | Structured, no PII fields | [Target intention] | ADR-011 |
| Health | `/health` outside `/api` | [Target intention] | ADR-011 |
| CORS | Configurable origin (the existing property is unused) | [Confirmed fact] `application.properties:5` | ADR-011 |
| Packaging and CI | Images per container; CI runs build, lint, test, audit | Not found in source code (searched: `Dockerfile`, `.github/workflows`) | ADR-012 |

## 6. NFR Budgets

| ID | Component (owner) | Baseline | Target budget | Tag |
|---|---|---|---|---|
| NFR-01 | Backend: reservation atomicity | One `synchronized (lock)` guards reservations (`PartService.java:41`, `:61`) | Preserved; one lock in the store | [Confirmed fact] |
| NFR-02 | Backend: booking atomicity | `bookJob` is not synchronized | No double-booking under concurrency | [Target intention] |
| NFR-03 | Backend: travel buffer | `TRAVEL_BUFFER_MINUTES = 45` (`TechnicianAvailabilityService.java:30`) | Unchanged | [Confirmed fact] |
| NFR-04 | Backend: idempotency | requestId + fingerprint, map never evicted | Same behaviour; eviction is out of scope | [Confirmed fact] |
| NFR-05 | Contract | Status codes and `{"message"}` body | Frozen | [Target intention] |
| NFR-06 | Backend: response time | NEEDS-EVIDENCE: no response-time target | measure first | NEEDS-EVIDENCE |
| NFR-07 | Backend: availability | NEEDS-EVIDENCE: no target | measure first | NEEDS-EVIDENCE |
| NFR-08 | Data: durability | None; resets on restart | None (ADR-006) | [Confirmed fact] |
| NFR-09 | Test coverage | 127 backend, 13 frontend, 36 MCP tests (grep count) | No loss; parity harness added | [Confirmed fact] |
| NFR-10 | MCP: call budget | `MAX_CALLS` default 100, warn at 80%, stop after 3 identical failures | Unchanged | [Confirmed fact] `mcp-server/src/budget.ts` |
| NFR-11 | MCP: backend timeout | 5 s (`client.ts`) | Unchanged | [Confirmed fact] |
| NFR-12 | Frontend: browser support | NEEDS-EVIDENCE | measure first | NEEDS-EVIDENCE |

## 7. Compliance and Data

| Flow | Captured | Stored | Transmitted | Isolation design | Proving test |
|---|---|---|---|---|---|
| PII-01 customer name | Booking form | In `Job` (memory) | In job/job-board JSON | Never written to logs | Log-capture test (T-AC-3) |
| PII-02 technician names | none (seeded) | In `Technician` | In technician/job-board JSON and 409 messages | Never written to logs | Log-capture test |
| PII-03 reservation `user`, `notes` | Reserve request | In `PartReservation` | In reservation JSON | Not logged; `notes` never read by rules | Log-capture + notes-as-data test |
| PII-04 MCP output | none | none | Tool output | `sanitize.ts` redacts email, phone, card; customer name kept by a prior decision | MCP sanitize tests |

- Regulated data not found: no email, phone, address, government id, card, health or financial fields in the models (`backend/.../model`).
- NEEDS-EVIDENCE: the applicable regulation, if any.

## 8. Conflicts and Open Assumptions

### Surfaced conflicts

| ID | Conflict | Case | Resolution |
|---|---|---|---|
| C-1 | Frozen contract vs. `@Valid` failures returning a non-`ApiError` body | `POST /api/jobs` with blank `customerName` | Human decision. Default: keep legacy body. |
| C-2 | Frozen behaviour vs. unsynchronized `bookJob` | Two concurrent bookings, same slot | Human decision. Default: fix (removes a defect). |
| C-3 | Two release styles | `DELETE /api/reservations/{id}` removes; `POST …/release` sets RELEASED | Keep both. |
| C-4 | In-memory only vs. no durability | Restart | In-memory wins (ADR-006). |
| C-5 | React rewrite vs. identical screens | Calendar, parts, job board | Scenario-level parity (ADR-004). |
| C-6 | Frozen tool contracts vs. `zod` upgrade | Tool input schemas | Prove unchanged by tests (ADR-010). |

### Open assumptions

| ID | ASSUMPTION | Needed from |
|---|---|---|
| A-1 | Exact version lines (Spring Boot 3.x, Vite, React, Node 22 patch). No resolver was run, so none is verified. | Engineer, at T-03 |
| A-2 | SPA is served from a static server image. | Architect |
| A-3 | Lint tool choice for Java (Checkstyle vs. Spotless). | Architect |
| A-4 | Container host and registry. | Platform owner |
| A-5 | Legacy `POST /api/jobs` validation-failure body. Measure with the parity harness. | T-01 |
| A-6 | Reservations have no expiry (confirmed in specs); no hold timer exists to port. | Product owner, if one is wanted |

### Own score estimate

Unscored. This file has not been through a validator. Weakest areas: version lines (A-1), tooling choices (A-3), and every NEEDS-EVIDENCE row in §6.

## 9. Traceability and Classification

### Feature coverage

| Feature | Target container and component | Tag |
|---|---|---|
| F1 Technician availability | Backend `TechnicianAvailabilityService`; SPA calendar | [Confirmed fact] `pipeline/features/feature-1-technician-availability.md` |
| F2 Parts reservation | Backend `PartService`; SPA parts screen; MCP reserve/release | [Confirmed fact] `pipeline/features/feature-2-parts-reservation.md` |
| F3 Release reservation | Backend `PartService`, `ReservationController`; SPA release | [Confirmed fact] `pipeline/features/feature-3-release-reservation.md` |
| F4 Low-stock list | Backend `DispatchController`; MCP read tools | [Confirmed fact] `pipeline/features/feature-4-low-stock-list.md` |
| F5 Dispatcher job board | Backend `JobBoardService`; SPA job board | [Confirmed fact] `pipeline/features/feature-5-dispatcher-job-board.md` |

### Claim counts by classification

Not counted. NEEDS-EVIDENCE: no script ran over this file. Counting by hand would be unreliable.
