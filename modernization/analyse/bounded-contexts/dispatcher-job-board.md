# Context: Dispatcher job board

Evidence tier: tier-1 (`modernization/analyse/code-graph-raw.md`). Named as a context because it has its own module (`JobBoardService`), its own DTO (`JobBoardRow`), its own screen and its own endpoint, and no state. It is a read-side projection of Technician scheduling data.

## Responsibility

List all jobs across technicians with the assigned technician's name, optionally filtered by start date and status, ordered by start time then id (`backend/src/main/java/com/serviceforge/service/JobBoardService.java:23-30`).

## Owned types and data

| Item | Kind | Evidence |
|---|---|---|
| `JobBoardRow` (id, customerName, technicianName, startTime, endTime, status) | DTO, immutable | `backend/src/main/java/com/serviceforge/dto/JobBoardRow.java:7-31` |
| `JobBoardService` | service, no fields except the store reference | `backend/src/main/java/com/serviceforge/service/JobBoardService.java:14-21` |
| Frontend: `JobBoardComponent`, `JobBoardService` (Angular), `JobBoardRow` interface | screen, HTTP wrapper, type | `frontend/src/app/job-board/job-board.component.ts:33-69`, `frontend/src/app/services/job-board.service.ts:8-23`, `frontend/src/app/models/job-board.model.ts:3-10` |
| Route `/job-board` | UI route | `frontend/src/app/app.module.ts:16` |

It owns no entity and no collection. State read: `MockDataStore.jobs` and `technicians` (`backend/src/main/java/com/serviceforge/service/JobBoardService.java:24`, `backend/src/main/java/com/serviceforge/service/JobBoardService.java:33`).

## Public surface

| Endpoint | Handler | Behaviour | Evidence |
|---|---|---|---|
| `GET /api/jobs?date&status` | `DispatchController#getJobs` | `date` must match `YYYY-MM-DD` and parse, else 400; `status` must be a `JobStatus` name, else 400; filters on start date and status | `backend/src/main/java/com/serviceforge/controller/DispatchController.java:44-69` |

Screen behaviour: date input and status select reload the list; response shape is checked before rendering and an in-flight request is cancelled when a new one starts (`frontend/src/app/job-board/job-board.component.html:12-26`, `frontend/src/app/job-board/job-board.component.ts:6-26`, `frontend/src/app/job-board/job-board.component.ts:47-67`). The MCP tool `get_jobs` calls the same endpoint with no filters (`mcp-server/src/server.ts:58`).

## Dependencies on other contexts

- Technician scheduling: reads every `Job` and the technician name; an unknown technician id displays "Unknown technician" (`backend/src/main/java/com/serviceforge/service/JobBoardService.java:33-35`).
- The row omits `technicianId` (`backend/src/main/java/com/serviceforge/dto/JobBoardRow.java:8-13`), although the MCP availability tool tells the model to take technician ids from a `technicianId` field of the job list (`mcp-server/src/server.ts:68`). That is a contract mismatch between this context and the MCP gateway.
