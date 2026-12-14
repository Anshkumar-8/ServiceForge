# Context: Parts reservation

Evidence tier: tier-1 (`modernization/analyse/code-graph-raw.md`). This is the one context with a real transaction boundary: a single monitor guards all of its state (`backend/src/main/java/com/serviceforge/service/PartService.java:41`).

## Responsibility

Hold parts stock for a SCHEDULED job, confirm a hold through a replaceable critic, release it, list active holds, and report derived availability and low-stock parts. Stock on hand never changes; availability is on hand minus active reservations on non-cancelled jobs (`backend/src/main/java/com/serviceforge/service/PartService.java:26-33`, `backend/src/main/java/com/serviceforge/service/PartService.java:326-335`).

## Owned types and data

| Item | Kind | Evidence |
|---|---|---|
| `Part` (id, sku, name, quantityOnHand) | entity E3, read-only after seeding | `backend/src/main/java/com/serviceforge/model/Part.java:3-38` |
| `PartReservation` (11 fields) | entity E4 | `backend/src/main/java/com/serviceforge/model/PartReservation.java:11-96` |
| `ReservationStatus` | enumeration | `backend/src/main/java/com/serviceforge/model/ReservationStatus.java:4-11` |
| Reservation ledger: `reservations`, `nextReservationId`, `remembered`, `lock` | state E6 / aggregate A1 | `backend/src/main/java/com/serviceforge/service/PartService.java:37-43` |
| `parts` list | state in `MockDataStore` (shared storage object) | `backend/src/main/java/com/serviceforge/data/MockDataStore.java:27`, `backend/src/main/java/com/serviceforge/data/MockDataStore.java:49-53` |
| `ReserveRequest`, `ReserveItemRequest`, `ReservationResult` | DTOs | `backend/src/main/java/com/serviceforge/dto/ReserveRequest.java:6-44`, `backend/src/main/java/com/serviceforge/dto/ReserveItemRequest.java:3-23`, `backend/src/main/java/com/serviceforge/dto/ReservationResult.java:8-55` |
| `ReservationCritic`, `DefaultReservationCritic`, `CriticVerdict`, `CriticUnavailableException` | policy seam and its default | `backend/src/main/java/com/serviceforge/service/ReservationCritic.java:9-13`, `backend/src/main/java/com/serviceforge/service/DefaultReservationCritic.java:14-41`, `backend/src/main/java/com/serviceforge/service/CriticVerdict.java:4-13`, `backend/src/main/java/com/serviceforge/service/CriticUnavailableException.java:4-9` |
| `ReservationController` and its four local exception handlers | web adapter | `backend/src/main/java/com/serviceforge/controller/ReservationController.java:22-70` |

Frontend parts that serve this context: `PartsReservationComponent` and `PartsService` (`frontend/src/app/parts-reservation/parts-reservation.component.ts:10-102`, `frontend/src/app/services/parts.service.ts:8-33`).

## Public surface

| Endpoint | Handler | Result codes read from code | Evidence |
|---|---|---|---|
| `GET /api/parts` | `DispatchController#getParts` | 200 | `backend/src/main/java/com/serviceforge/controller/DispatchController.java:93-96` |
| `GET /api/parts/low-stock?threshold` | `DispatchController#getLowStockParts` | 200, 400 | `backend/src/main/java/com/serviceforge/controller/DispatchController.java:102-119` |
| `GET /api/parts/{sku}` | `DispatchController#getPart` | 200, 404 | `backend/src/main/java/com/serviceforge/controller/DispatchController.java:121-128` |
| `POST /api/parts/{sku}/reservations` | `DispatchController#reservePart` | 201, 400, 404, 409 | `backend/src/main/java/com/serviceforge/controller/DispatchController.java:130-143` |
| `GET /api/reservations?sku&jobId` | `DispatchController#listReservations` | 200, 404 | `backend/src/main/java/com/serviceforge/controller/DispatchController.java:151-159` |
| `DELETE /api/reservations/{id}` | `DispatchController#releaseReservation` | 200, 400, 404 | `backend/src/main/java/com/serviceforge/controller/DispatchController.java:162-175` |
| `POST /api/jobs/{jobId}/reservations` | `ReservationController#reserve` | 201, 400, 404, 409 | `backend/src/main/java/com/serviceforge/controller/ReservationController.java:31-34` |
| `POST /api/reservations/{id}/confirm` | `ReservationController#confirm` | 200, 404, 409, 503 | `backend/src/main/java/com/serviceforge/controller/ReservationController.java:36-39` |
| `POST /api/reservations/{id}/release` | `ReservationController#release` | 200, 404 | `backend/src/main/java/com/serviceforge/controller/ReservationController.java:41-45` |

Callers inside the subject: the frontend uses `GET /api/parts`, `POST /api/parts/{sku}/reservations`, `GET /api/reservations`, `POST /api/reservations/{id}/confirm` and `DELETE /api/reservations/{id}` (`frontend/src/app/services/parts.service.ts:14-32`); the MCP server uses `GET /api/parts`, `GET /api/parts/{sku}`, `GET /api/reservations`, `POST /api/parts/{sku}/reservations` and `DELETE /api/reservations/{id}` (`mcp-server/src/server.ts:95`, `mcp-server/src/server.ts:114`, `mcp-server/src/server.ts:140-143`, `mcp-server/src/server.ts:170`). Not found in source code: any caller inside the subject of `POST /api/jobs/{jobId}/reservations`, `POST /api/reservations/{id}/release` or `GET /api/parts/low-stock` (searched `low-stock`, `/release` and `jobs/${` in non-test `frontend/src` and `mcp-server/src`; the only hits are documentation text on the "How it works" page, `frontend/src/app/how-it-works/how-it-works.component.html:155`, `frontend/src/app/how-it-works/how-it-works.component.html:161`); they are reachable only by an outside client.

Disclosure: `GET /api/reservations` returns `PartReservation` objects directly, so `user`, `notes`, `requestId`, `createdAt` and `decisionReason` are in the body when non-null (`backend/src/main/java/com/serviceforge/controller/DispatchController.java:155`, `backend/src/main/java/com/serviceforge/model/PartReservation.java:11`, `backend/src/main/java/com/serviceforge/model/PartReservation.java:64-78`).

## Dependencies on other contexts

- Technician scheduling: reads `Job` status and existence (`backend/src/main/java/com/serviceforge/service/PartService.java:111-116`, `backend/src/main/java/com/serviceforge/service/PartService.java:179-189`, `backend/src/main/java/com/serviceforge/service/PartService.java:330-331`); a job that is missing counts as not reserving stock (`backend/src/main/java/com/serviceforge/service/PartService.java:330-331`, `.orElse(false)`). This read happens inside the reservation lock but the job list is not protected by it.
- Shared storage: obtains `Part` and `Job` through `MockDataStore` (`backend/src/main/java/com/serviceforge/service/PartService.java:49`, `backend/src/main/java/com/serviceforge/service/PartService.java:53-57`).
- Is called by the MCP gateway context for reads and the two write tools (`mcp-server/src/server.ts:83-179`).
