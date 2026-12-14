# Domain glossary (as-is)

Business terms are the words the screens, tool descriptions and error messages use. Code identifiers are the names in source. Evidence tier: tier-1 (`modernization/analyse/code-graph-raw.md`).

## Terms

| Business term | Code identifier(s) | Where each appears |
|---|---|---|
| Technician | `Technician`, `technicianId`, `TechnicianService` | `backend/src/main/java/com/serviceforge/model/Technician.java:3`, `backend/src/main/java/com/serviceforge/model/Job.java:8`, `frontend/src/app/services/technician.service.ts:9` |
| Region | `Technician.region` | `backend/src/main/java/com/serviceforge/model/Technician.java:7`, `frontend/src/app/technician-calendar/technician-calendar.component.html:9` |
| Job (customer visit) | `Job`, `jobId`, `JobStatus` | `backend/src/main/java/com/serviceforge/model/Job.java:5`, `backend/src/main/java/com/serviceforge/model/PartReservation.java:16`, `frontend/src/app/models/job.model.ts:3` |
| Customer | `customerName` | `backend/src/main/java/com/serviceforge/model/Job.java:9`, `backend/src/main/java/com/serviceforge/dto/BookJobRequest.java:13-14` |
| Scheduled / Completed / Cancelled | `JobStatus.SCHEDULED`, `COMPLETED`, `CANCELLED` | `backend/src/main/java/com/serviceforge/model/JobStatus.java:4-6`, `frontend/src/app/models/job.model.ts:1` |
| Book a job | `bookJob`, `BookJobRequest`, `POST /api/jobs` | `backend/src/main/java/com/serviceforge/service/TechnicianAvailabilityService.java:58`, `backend/src/main/java/com/serviceforge/controller/JobController.java:25-26`, `frontend/src/app/services/technician.service.ts:23-25` |
| Travel buffer | `TRAVEL_BUFFER_MINUTES`, `travelBufferMinutes`, `overlapsWithBuffer` | `backend/src/main/java/com/serviceforge/service/TechnicianAvailabilityService.java:30`, `backend/src/main/java/com/serviceforge/controller/DispatchController.java:82`, `backend/src/main/java/com/serviceforge/service/TechnicianAvailabilityService.java:102` |
| Availability (technician is free) | `isAvailable`, `available` in the availability reply, `get_technician_availability` | `backend/src/main/java/com/serviceforge/service/TechnicianAvailabilityService.java:91`, `backend/src/main/java/com/serviceforge/controller/DispatchController.java:81`, `mcp-server/src/server.ts:62` |
| Job board / dispatcher | `JobBoardService`, `JobBoardRow`, `JobBoardComponent`, `get_jobs` | `backend/src/main/java/com/serviceforge/service/JobBoardService.java:15`, `backend/src/main/java/com/serviceforge/dto/JobBoardRow.java:7`, `frontend/src/app/job-board/job-board.component.ts:33`, `mcp-server/src/server.ts:50` |
| Assigned technician | `technicianName` | `backend/src/main/java/com/serviceforge/dto/JobBoardRow.java:10`, `backend/src/main/java/com/serviceforge/service/JobBoardService.java:33-35` |
| Part | `Part`, `partId`, `PartsService` | `backend/src/main/java/com/serviceforge/model/Part.java:3`, `backend/src/main/java/com/serviceforge/dto/ReserveItemRequest.java:5`, `frontend/src/app/services/parts.service.ts:8` |
| SKU | `sku` | `backend/src/main/java/com/serviceforge/model/Part.java:6`, `backend/src/main/java/com/serviceforge/model/PartReservation.java:15`, `mcp-server/src/server.ts:92` |
| On hand | `quantityOnHand`, `stock` (same value in the parts row) | `backend/src/main/java/com/serviceforge/model/Part.java:8`, `backend/src/main/java/com/serviceforge/service/PartService.java:342-343` |
| Available (stock) | `available`, `availableOf` | `backend/src/main/java/com/serviceforge/service/PartService.java:326-335`, `frontend/src/app/models/part.model.ts:5` |
| Low stock / threshold | `listLowStock`, `threshold`, `/api/parts/low-stock` | `backend/src/main/java/com/serviceforge/service/PartService.java:71`, `backend/src/main/java/com/serviceforge/controller/DispatchController.java:102-103` |
| Reservation | `PartReservation`, `reservations`, `ReservationResult` | `backend/src/main/java/com/serviceforge/model/PartReservation.java:12`, `backend/src/main/java/com/serviceforge/service/PartService.java:39`, `backend/src/main/java/com/serviceforge/dto/ReservationResult.java:8` |
| Hold / Held | `ReservationStatus.HELD`, "hold" in messages, `hasActiveHold` | `backend/src/main/java/com/serviceforge/model/ReservationStatus.java:5`, `backend/src/main/java/com/serviceforge/service/PartService.java:269-272` |
| Active reservation | `ReservationStatus.isActive()` (HELD or CONFIRMED) | `backend/src/main/java/com/serviceforge/model/ReservationStatus.java:7-10` |
| Confirm | `confirm`, `CONFIRMED`, `POST /api/reservations/{id}/confirm` | `backend/src/main/java/com/serviceforge/service/PartService.java:228`, `backend/src/main/java/com/serviceforge/controller/ReservationController.java:36-39`, `frontend/src/app/services/parts.service.ts:26-28` |
| Reject | `REJECTED`, `decisionReason` | `backend/src/main/java/com/serviceforge/service/PartService.java:246-247`, `backend/src/main/java/com/serviceforge/model/PartReservation.java:88-95` |
| Release (status change, keeps the row) | `releaseHold`, `RELEASED`, `POST /api/reservations/{id}/release` | `backend/src/main/java/com/serviceforge/service/PartService.java:254-262`, `backend/src/main/java/com/serviceforge/controller/ReservationController.java:41-45` |
| Release (delete, removes the row) | `release(Long)`, `DELETE /api/reservations/{id}`, tool `release_part`, UI "Release" button | `backend/src/main/java/com/serviceforge/service/PartService.java:133`, `backend/src/main/java/com/serviceforge/controller/DispatchController.java:162-163`, `mcp-server/src/server.ts:149`, `frontend/src/app/parts-reservation/parts-reservation.component.html:66` |
| Critic (reservation check) | `ReservationCritic`, `DefaultReservationCritic`, `CriticVerdict` | `backend/src/main/java/com/serviceforge/service/ReservationCritic.java:9`, `backend/src/main/java/com/serviceforge/service/DefaultReservationCritic.java:15`, `backend/src/main/java/com/serviceforge/service/CriticVerdict.java:4` |
| Critic unavailable | `CriticUnavailableException`, HTTP 503 | `backend/src/main/java/com/serviceforge/service/CriticUnavailableException.java:4`, `backend/src/main/java/com/serviceforge/controller/ReservationController.java:66-69` |
| Request id (idempotency key) | `requestId`, `remembered`, `fingerprint` | `backend/src/main/java/com/serviceforge/dto/ReserveRequest.java:8`, `backend/src/main/java/com/serviceforge/service/PartService.java:43`, `backend/src/main/java/com/serviceforge/service/PartService.java:315-318` |
| Reserved by (user) | `user` | `backend/src/main/java/com/serviceforge/model/PartReservation.java:19`, `backend/src/main/java/com/serviceforge/dto/ReserveRequest.java:9` |
| Notes | `notes` | `backend/src/main/java/com/serviceforge/model/PartReservation.java:20-21`, `backend/src/main/java/com/serviceforge/dto/ReserveRequest.java:10` |
| Error message (to the user) | `ApiError.message` | `backend/src/main/java/com/serviceforge/dto/ApiError.java:5`, `frontend/src/app/parts-reservation/parts-reservation.component.ts:95` |
| Seed data / mock data | `MockDataStore.seed` | `backend/src/main/java/com/serviceforge/data/MockDataStore.java:30-31` |
| Dispatcher tools (MCP) | `get_jobs`, `get_technician_availability`, `get_part_stock`, `list_reservations`, `reserve_part`, `release_part` | `mcp-server/src/server.ts:49`, `mcp-server/src/server.ts:61`, `mcp-server/src/server.ts:83`, `mcp-server/src/server.ts:98`, `mcp-server/src/server.ts:119`, `mcp-server/src/server.ts:148` |
| Scope (read, dispatch) | `Scope`, `SERVICEFORGE_SCOPE`, `parseScope` | `mcp-server/src/scope.ts:5-15` |
| Confirmation | `confirmed`, `requireConfirmation` | `mcp-server/src/confirm.ts:13`, `mcp-server/src/server.ts:131-133` |
| Call budget | `CallBudget`, `MAX_CALLS`, `DEFAULT_MAX_CALLS` | `mcp-server/src/budget.ts:8`, `mcp-server/src/budget.ts:20`, `mcp-server/src/index.ts:11` |
| Data header / redaction | `DATA_HEADER`, `REDACTED`, `INJECTION_MARK` | `mcp-server/src/sanitize.ts:10`, `mcp-server/src/sanitize.ts:30-31` |

## Words with two meanings

- "Release" is two operations (status change versus delete), listed as two terms above.
- "Available" means technician freedom in the scheduling context (`backend/src/main/java/com/serviceforge/service/TechnicianAvailabilityService.java:91`) and spare stock in the parts context (`backend/src/main/java/com/serviceforge/service/PartService.java:326`); it never means service availability (see `modernization/scan/nfr-baseline.md`, NFR-14).
- "Scope": `SERVICEFORGE_SCOPE` in the MCP gateway (`mcp-server/src/scope.ts:5`) versus "job-scoped" in the reservation comments (`backend/src/main/java/com/serviceforge/controller/ReservationController.java:17`).
- "Feature N" labels in source and UI text (for example "Feature 2 — Parts Stock Reservation") are delivery-history names, not domain terms (`frontend/src/app/dashboard/dashboard.component.html:17`).

## Suspected injection

None found in the files read for this document.
