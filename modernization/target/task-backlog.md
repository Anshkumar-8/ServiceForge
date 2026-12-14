# Task backlog

Status: draft. Estimates are relative (S/M/L). Milestones: M1 (S0), M2 (S1–S2), M3 (S3), M4 (S4–S5), M5 (S6). `T-AC-n` criteria are defined at the end.

| Id | EPIC | Modules | Depends on | Milestone | Estimate | Acceptance criterion | Evidence |
|---|---|---|---|---|---|---|---|
| T-01 | EP-1 | cross-cutting | none | M1 | L | Tag legacy; harness replays one request set against legacy and target and diffs status, body, headers. Measures A-5. | `backend/.../controller/*.java` |
| T-02 | EP-1 | cross-cutting | none | M1 | M | Lint, test scripts and CVE/SAST/secrets gates run for all three containers. | Not found in source code (no lint/CI config) |
| T-03 | EP-2 | backend model, dto | T-01 | M2 | S | Entities, enums and DTOs reproduce legacy fields; compliance review done. | `backend/.../model`, `dto` |
| T-04 | EP-2 | backend data | T-03 | M2 | M | Store seeds the same data; one lock; reads return immutable snapshots. | `MockDataStore.java` |
| T-05 | EP-2 | backend service (parts) | T-04 | M2 | L | Reserve, confirm, release, idempotency and critic match legacy; concurrency tests port. | `PartService.java:41`, `:61` |
| T-06 | EP-2 | backend service (scheduling) | T-04 | M2 | M | 45-minute buffer and overlap rule match legacy; `bookJob` race test passes. | `TechnicianAvailabilityService.java:30` |
| T-07 | EP-2 | backend service (job board) | T-04 | M2 | S | Job board filter, sort (start, then id) and 400s match legacy. | `JobBoardService.java` |
| T-08 | EP-2 | backend tests | T-05, T-06, T-07 | M2 | M | All 127 legacy backend tests pass or have a named, human-approved change. | inventory test counts |
| T-09 | EP-3 | backend controller | T-05, T-06, T-07 | M3 | M | Every endpoint in the contract table returns legacy status and body. | `DispatchController.java` |
| T-10 | EP-3 | backend controller | T-09 | M3 | S | One `ApiErrorAdvice` replaces per-controller handlers; mapping per ADR-008. | `ReservationController.java` |
| T-11 | EP-3 | backend app root | T-09 | M3 | S | CORS origin read from config; `/health` outside `/api`. | `application.properties:5` |
| T-12 | EP-3 | backend logging | T-09 | M3 | S | Structured logs; T-AC-3 log-capture test passes. | none (no logging today) |
| T-13 | EP-3 | backend compliance | T-10, T-12 | M3 | S | Compliance review of controllers, DTOs and logs signed off by a person. | `compliance` rows in routing table |
| T-14 | EP-4 | mcp-server | T-02 | M3 | S | Node 22 build and test scripts pass. | `mcp-server/package.json` |
| T-15 | EP-4 | mcp-server | T-14 | M3 | M | `zod` and SDK upgraded; tool schemas unchanged (C-6). | `mcp-server/package.json:13-14` |
| T-16 | EP-4 | mcp-server | T-15 | M3 | S | Scope gating, confirm gate, budget and sanitizer tests (36) pass. | `mcp-server/src/*.test.ts` |
| T-17 | EP-4 | mcp-server | T-16 | M3 | S | T-AC-4: stub-backend test shows the output sanitizer still redacts email, phone, card. | `sanitize.ts` |
| T-18 | EP-5 | frontend shell, services, models | T-09 | M4 | M | Vite app with hash routes `/`, `/job-board`, `/how-it-works`; services isolate HTTP; API base URL is config. | `frontend/src/app` |
| T-19 | EP-5 | frontend parts-reservation | T-18 | M4 | M | Reserve, confirm, release scenarios pass. | `parts-reservation` component |
| T-20 | EP-5 | frontend technician-calendar | T-18 | M4 | M | Technician select, job table and booking form scenarios pass. | `technician-calendar` component |
| T-21 | EP-5 | frontend job-board | T-18 | M4 | M | Date and status filter scenarios pass. | `job-board.component.ts` |
| T-22 | EP-5 | frontend dashboard, how-it-works | T-19, T-20 | M4 | S | Dashboard embeds calendar and parts; how-it-works page and its images render. | `how-it-works.component.html` |
| T-23 | EP-6 | all | T-13, T-17, T-22 | M5 | M | One image per container builds. | none (no Dockerfile today) |
| T-24 | EP-6 | all | T-23 | M5 | S | CI runs build, lint, test, audit on every PR. | none (no workflows today) |
| T-25 | EP-6 | all | T-24 | M5 | S | Final parity run green; open assumptions A-1…A-6 closed or carried. | `target-architecture.md` §8 |

## Target-only criteria

| Id | Criterion |
|---|---|
| T-AC-1 | A parity diff exists only where a human approved it (C-1, C-2). |
| T-AC-2 | Two concurrent bookings of one slot yield one 201 and one 409. |
| T-AC-3 | No log line contains a customer, technician or reservation `user`/`notes` value. |
| T-AC-4 | MCP output redaction (email, phone, card) is unchanged. |
| T-AC-5 | `/health` returns 200 and is not under `/api`. |
| T-AC-6 | Each container builds an image and CI fails on a high or critical finding. |
