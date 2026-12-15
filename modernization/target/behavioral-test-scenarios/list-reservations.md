# Scenarios: review active reservations (F-10)

Capability: list the reservations that currently hold stock, optionally by sku or job. Modules: `com.serviceforge.controller`, `com.serviceforge.service`, `com.serviceforge.model`, `frontend/src/app/parts-reservation`, `frontend/src/app/services`, `mcp-server/src`. Tasks: T-18, T-21, T-31. Decision that touches it: ADR-010 (replicate `user` and `notes` in the list; `Proposed`, no HUMAN task). Anchor key as in `technician-roster.md`.

## Scenarios

| Id | Given | When | Then | ACs covered | Parity anchor |
|---|---|---|---|---|---|
| LR-01 | holds made through the sku route and the job route; MCP stub | `GET /api/reservations`, `?sku=`, `?jobId=`; `list_reservations` with optional `sku` and `jobId` | each row has `id`, `sku`, `jobId`, `quantity`, `status` and, when present, `partId`, `user`, `notes`, `requestId`, `createdAt`, `decisionReason`; filters narrow; the tool accepts a trimmed non-empty sku and a positive whole jobId | AC-10.1 | #96 `t8_listEmptyThenOrderedThenAfterRelease`; #97 `t9_filters`; #36 `r32_skuRouteReserves201HeldAndSharesTheStoreWithTheJobRoute`; #33 `xcheck_integration_bookJobThenListReserveConfirmReleaseRestoresAvailable` |
| LR-02 | unknown sku `NOPE`; `jobId=abc` | list with each filter | 404 listing known skus; the non-numeric `jobId` answer equals the T-09 capture and is NEEDS-EVIDENCE until then (EC-04) | AC-10.2 | #97 `t9_filters` (unknown sku); GAP row for AC-10.2 not separate; harness capture, ADR-015 |
| LR-03 | the reservations screen (Vitest) | it starts, and after each reserve, confirm or release; the list is empty | table columns ID, Job, Part (sku), Quantity, Status pill; no filter is sent; empty shows "No reservations." | AC-10.3 | GAP AC-10.3 (component test, T-31) |
| LR-04 | one active hold | `GET /api/reservations` twice, then `GET /api/parts` | identical bodies and unchanged stock | AC-10.4 | GAP AC-10.4 |
| LR-05 | a failing list request with a `message`; one without | the screen loads | the server `message` or "Could not load reservations." | AC-10.5 | GAP AC-10.5 |
| LR-06 | HELD, CONFIRMED, REJECTED, RELEASED rows; a released cancelled-job hold | list | only HELD and CONFIRMED rows, in creation order; REJECTED and RELEASED rows and released rows are absent | AC-10.6 | #96 `t8_listEmptyThenOrderedThenAfterRelease`; #94 `t7_cancelledJobReleaseIs200NoAvailabilityChangeAndGoneFromList` |
| LR-07 | a reservation with `user` and `notes` (ADR-010 replicated) | the table renders | the screen shows only ID, Job, Part, Quantity and Status; `user` and `notes` are in the JSON but not on screen | AC-10.1, AC-10.3 | harness body diff of `GET /api/reservations`; component test asserts the absence of `user` and `notes` text |
