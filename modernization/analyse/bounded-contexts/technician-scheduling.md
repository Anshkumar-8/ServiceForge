# Context: Technician scheduling

Evidence tier: tier-1 (`modernization/analyse/code-graph-raw.md`). A context is named here because its types, its transaction and its endpoints form a distinct cluster in the module edges: `controller -> service` edges from `JobController` and `TechnicianController` reach only `TechnicianAvailabilityService`, which reaches only `MockDataStore` (`modernization/analyse/code-graph-raw.md`, call edges, DI rows for these three classes).

## Responsibility

Know who the technicians are, list a technician's jobs, answer "is this technician free in this window", and book a job for a technician without overlapping another non-cancelled job once a 45-minute travel buffer is added (`backend/src/main/java/com/serviceforge/service/TechnicianAvailabilityService.java:30`, `backend/src/main/java/com/serviceforge/service/TechnicianAvailabilityService.java:50-100`).

## Owned types and data

| Item | Kind | Evidence |
|---|---|---|
| `Technician` (id, name, region) | entity E1 | `backend/src/main/java/com/serviceforge/model/Technician.java:3-34` |
| `Job` (id, technicianId, customerName, startTime, endTime, status) | entity E2, written here only | `backend/src/main/java/com/serviceforge/model/Job.java:5-51` |
| `JobStatus` | enumeration, shared with the other contexts | `backend/src/main/java/com/serviceforge/model/JobStatus.java:3-7` |
| `BookJobRequest` | request DTO | `backend/src/main/java/com/serviceforge/dto/BookJobRequest.java:8-53` |
| `technicians` and `jobs` lists, `jobIdSequence` | state in `MockDataStore` (shared storage object, see context map) | `backend/src/main/java/com/serviceforge/data/MockDataStore.java:25-28` |
| `TRAVEL_BUFFER_MINUTES` = 45 | constant | `backend/src/main/java/com/serviceforge/service/TechnicianAvailabilityService.java:30` |
| Aggregate A2 (technician schedule) | declared, unprotected | see `modernization/analyse/domain-model.md`, Aggregates |

Frontend parts that serve this context: `TechnicianCalendarComponent` (technician chips, job table, booking form) and `TechnicianService` (`frontend/src/app/technician-calendar/technician-calendar.component.ts:11-75`, `frontend/src/app/services/technician.service.ts:9-26`).

## Public surface

| Endpoint | Handler | Result codes read from code | Evidence |
|---|---|---|---|
| `GET /api/technicians` | `TechnicianController#getAllTechnicians` | 200 | `backend/src/main/java/com/serviceforge/controller/TechnicianController.java:25-28` |
| `GET /api/technicians/{id}` | `TechnicianController#getTechnician` | 200, 404 | `backend/src/main/java/com/serviceforge/controller/TechnicianController.java:30-35` |
| `GET /api/technicians/{id}/jobs` | `TechnicianController#getJobsForTechnician` | 200, 404 | `backend/src/main/java/com/serviceforge/controller/TechnicianController.java:37-44` |
| `POST /api/jobs` | `JobController#bookJob` | 201, 400, 404, 409 | `backend/src/main/java/com/serviceforge/controller/JobController.java:25-41` |
| `GET /api/technicians/{id}/availability?start&end` | `DispatchController#getAvailability` | 200, 400, 404 | `backend/src/main/java/com/serviceforge/controller/DispatchController.java:72-91` |

Not found in source code: any endpoint that updates, cancels or completes a job, or that creates or edits a technician (searched `PutMapping`, `PatchMapping`, `DeleteMapping` in `backend/src/main`; the only `DeleteMapping` is `backend/src/main/java/com/serviceforge/controller/DispatchController.java:162`, for reservations).

Used by the frontend: technician list, jobs per technician and booking (`frontend/src/app/services/technician.service.ts:15-25`). Used by the MCP server: availability only (`mcp-server/src/server.ts:75-80`).

## Dependencies on other contexts

- Reads nothing from Parts reservation.
- Is read by Parts reservation: `PartService` looks up `Job` by id and status through `MockDataStore.findJob` (`backend/src/main/java/com/serviceforge/service/PartService.java:111`, `backend/src/main/java/com/serviceforge/service/PartService.java:179`, `backend/src/main/java/com/serviceforge/service/PartService.java:330`) and `DefaultReservationCritic` does the same (`backend/src/main/java/com/serviceforge/service/DefaultReservationCritic.java:28-32`).
- Is read by Job board: `JobBoardService` reads all jobs and looks up the technician name (`backend/src/main/java/com/serviceforge/service/JobBoardService.java:24`, `backend/src/main/java/com/serviceforge/service/JobBoardService.java:33-35`).
- Transaction note: booking is one unsynchronised check-then-save (`backend/src/main/java/com/serviceforge/service/TechnicianAvailabilityService.java:58-85`), so it shares no lock with the reservation ledger (`backend/src/main/java/com/serviceforge/service/PartService.java:41`).
