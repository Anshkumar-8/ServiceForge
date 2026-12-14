# ADR log (append-only)

Every record is `Proposed`. A person accepts it at the gate.

## ADR-001: Keep one Backend API deployable with scheduling and parts reservation as internal modules
- Status: Proposed
- Affects: Backend API
- Context: Both features share one in-memory store and one process (`backend/.../data/MockDataStore.java`, `PartService.java`); UP-03.
- Decision: One Spring Boot application. Scheduling and parts stay packages inside it.
- Alternatives considered: Split into two services. Rejected: no database, no network boundary needed, and it would break atomicity across jobs and holds.
- Consequences: Simple deployment; single-instance only.
- Classification: Target intention (UP-03, NFR-01)

## ADR-002: Build the Backend API on Java 21 with the current Spring Boot 3.x line and Maven
- Status: Proposed
- Affects: Backend API
- Context: Java 17 and Boot 3.2.5 today (`backend/pom.xml:10`, `:21`). Same programming model.
- Decision: Java 21 LTS, the current Boot 3.x, Maven. Exact versions are ASSUMPTION A-1.
- Alternatives considered: Boot 4.x (larger change, no requirement); stay on 3.2.5 (out of support).
- Consequences: Small code change; dependency audit must pass on the new line.
- Classification: Target intention (UP-01, A-1)

## ADR-003: Preserve atomicity with one lock in the store and immutable snapshots; fix `bookJob`
- Status: Proposed
- Affects: MockDataStore, PartService, TechnicianAvailabilityService
- Context: `PartService` guards reservations with one `synchronized (lock)` (`PartService.java:41`, `:61`). `MockDataStore` lists are plain `ArrayList`s; `bookJob` is unsynchronized (inventory; known gap in feature specs).
- Decision: One `ReentrantLock` owned by the store covers booking and reservation writes. Reads return immutable snapshots.
- Alternatives considered: Per-part locks (more throughput, more risk; no NFR asks for it); concurrent collections only (does not make check-then-insert atomic).
- Consequences: Removes the double-booking race (C-2). A single lock caps throughput; NFR-06 is unmeasured.
- Classification: Target intention (NFR-01, NFR-02, C-2)

## ADR-004: Build the Frontend SPA with React, TypeScript and Vite and reproduce behaviour exactly
- Status: Proposed
- Affects: Frontend SPA
- Context: Angular ^17.3, NgModules, hash routing (`frontend/package.json:14`); Karma/Jasmine tests.
- Decision: React + TypeScript + Vite, hash routing kept (`/`, `/job-board`, `/how-it-works`). Services isolate HTTP; components render.
- Alternatives considered: Upgrade Angular (smaller change but contradicts UP-01).
- Consequences: Full rewrite of three screens. Parity is proved by behaviour scenarios, not pixels (C-5).
- Classification: Target intention (UP-01, UP-05, C-5)

## ADR-005: Keep the Dispatcher MCP Server as a Node 22 / TypeScript stdio adapter with frozen tool contracts
- Status: Proposed
- Affects: Dispatcher MCP Server
- Context: Tools only (no resources or prompts); write tools registered only in `dispatch` scope; stdout is the protocol channel (`mcp-server/src/server.ts`, `index.ts`).
- Decision: Same tools, names, schemas and guardrails (`budget`, `confirm`, `sanitize`, `scope`). No resources or prompts are added.
- Alternatives considered: Rewrite in Java (no requirement); add resources/prompts (new scope).
- Consequences: Low change; depends on backend response shapes.
- Classification: Target intention (UP-02)

## ADR-006: Keep MockDataStore in memory with no database
- Status: Proposed
- Affects: MockDataStore, Backend API
- Context: UP-03; no persistence dependency; reset on restart.
- Decision: In-memory, same seed data at startup.
- Alternatives considered: H2. Rejected: forbidden without a later ADR.
- Consequences: Simple parity. No durability, restart recovery or multi-instance use.
- Classification: Target intention (UP-03, NFR-08)

## ADR-007: Keep caller-claimed identity and unrestricted release; add no authentication
- Status: Proposed
- Affects: Backend API, Dispatcher MCP Server
- Context: No auth anywhere; any caller may release any reservation (`pipeline/features/feature-3-release-reservation.md` A5). `notes` is stored text only.
- Decision: Keep 1:1. Record it as risk R-01 for a person to decide.
- Alternatives considered: Add auth now (new scope, changes the contract).
- Consequences: Known exposure of customer and technician names to any caller.
- Classification: Target intention (UP-02, R-01)

## ADR-008: Centralise error mapping in `ApiErrorAdvice` and keep every legacy status and message
- Status: Proposed
- Affects: Controllers
- Context: Handlers live per controller (`DispatchController`, `ReservationController`). `@Valid` failures on `POST /api/jobs` return Spring's default body (inventory).
- Decision: One `@RestControllerAdvice`. Mapping: InvalidBooking/bad JSON → 400, IllegalArgument → 404, IllegalState → 409, CriticUnavailable → 503. Body `{"message"}`. The `@Valid` body stays as legacy until C-1 is decided.
- Alternatives considered: Fix the `@Valid` body now (contract change).
- Consequences: Less duplication. A-5 must be measured first.
- Classification: Target intention (NFR-05, C-1, A-5)

## ADR-009: Prove parity with an equivalence harness over a recorded request set
- Status: Proposed
- Affects: Test strategy, CI
- Context: 127 backend tests exist but no replay of requests against two builds.
- Decision: A harness replays one request set against the legacy build and the target and compares status, body and allow-listed headers.
- Alternatives considered: Port tests only (misses contract drift).
- Consequences: Needs a frozen legacy build (a git tag, to be created at T-01).
- Classification: Target intention (NFR-05, NFR-09)

## ADR-010: Handle dependency findings with audit gates and a `zod` upgrade
- Status: Proposed
- Affects: Dispatcher MCP Server, Frontend SPA, Backend API
- Context: `zod` 3.25.76 and SDK 1.32.2 pinned (`mcp-server/package.json:13-14`). No dependency, SAST or secrets scan exists for any container.
- Decision: Upgrade `zod` and the SDK together; add audit, SAST and secrets gates that fail on high or critical findings.
- Alternatives considered: Leave pinned (finding stays open).
- Consequences: The upgrade may be blocked by SDK compatibility (R-03). Tool schemas re-proved (C-6).
- Classification: Target intention (C-6, R-02, R-03)

## ADR-011: Add structured logging, a health endpoint and configurable CORS as additive scope
- Status: Proposed
- Affects: Backend API
- Context: No logging code, no Actuator, CORS origin hardcoded while `serviceforge.cors.allowed-origin` is unused (`application.properties:5`).
- Decision: Structured logs with no PII fields; `/health` outside `/api`; CORS origin read from the existing property.
- Alternatives considered: No logging (blind operation).
- Consequences: New code paths must pass the log-capture test (T-AC-3).
- Classification: Target intention (PII-01…03)

## ADR-012: Package each container as an image and stay host-neutral
- Status: Proposed
- Affects: all containers
- Context: No Dockerfile or CI workflow exists.
- Decision: One image per container and a CI workflow for build, lint, test, audit. Host and registry are ASSUMPTION A-4.
- Alternatives considered: Compose-only (hides per-container builds).
- Consequences: Deployment is out of scope.
- Classification: Target intention (A-4)

## ADR-013: Freeze the REST contract at legacy shape
- Status: Proposed
- Affects: Backend API, Frontend SPA, Dispatcher MCP Server
- Context: Endpoint table in `target/lld-specs/backend-controller.md`.
- Decision: Paths, status codes and body shapes do not change. Changes require a new ADR.
- Alternatives considered: Version the API (no consumer needs it).
- Consequences: Defects such as the two release styles stay (C-3).
- Classification: Target intention (UP-02, NFR-05)
