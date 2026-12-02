# Feature 3 decisions — Release part reservations

Facts later features may need. Dispatcher accepted all spec assumptions A1-A8 and OQ1-OQ6 as written.

- **D1 Release = delete (OQ1/A1).** `PartService.release(id)` removes the reservation from the in-memory list inside the same `lock` as `reserve()`. No `released` flag, no status field on `PartReservation`. Repeat release of the same id is 404 `No reservation with id <id>`.
- **D2 Availability stays derived.** `availableOf()` is unchanged; removal from the list restores stock. `quantityOnHand` is never modified.
- **D3 DELETE returns 200 with the released reservation body (OQ2)** `{id, sku, jobId, quantity}`.
- **D4 Endpoints.** `DELETE /api/reservations/{id}` (id taken as String in the controller; non-numeric -> 400 `ApiError`, unknown -> 404) and `GET /api/reservations?sku=&jobId=` (creation order; unknown sku -> 404 with the known-skus message from `findPart`; no match -> 200 `[]`). Both in `DispatchController`; service method `listReservations(sku, jobId)`.
- **D5 Partial release out of scope (OQ3).** Whole reservation only.
- **D6 MCP (OQ4/OQ6).** New `release_part` (write; confirmation by description wording only, no `confirmed` argument) and read-only `list_reservations` (optional `sku`, `jobId`). `reserve_part` description no longer says "Cannot be undone"; it points to `release_part`. `callBackend` in `mcp-server/src/client.ts` now allows method `DELETE`.
- **D7 Frontend (OQ5).** Parts-reservation screen lists server reservations (loaded on init and after reserve/release), Release button per row guarded by `window.confirm`; HTTP in `PartsService` (`getReservations`, `release`). After a release error (e.g. 404) the list and stock are reloaded and the backend message is shown.
- **D8 Buffer untouched.** The 45-minute travel buffer is not used or duplicated; no booking logic changed.
- **D9 Test-visible notes.** No `Job`/`JobStatus`/`TechnicianAvailabilityService` changes. Frontend check is manual (no test runner).
