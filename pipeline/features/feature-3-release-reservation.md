# Feature 3 — Release Parts Reservation

| Field | Value |
|---|---|
| **Status** | Candidate-built / in progress. Spec only; awaiting human review of the assumptions (A1-A8) and open questions (OQ1-OQ6) before the developer step. |
| **One-line intent** | Let a dispatcher release (undo) a parts reservation so the held stock returns to available immediately, without restarting the backend. |
| **Depends on** | (a) Feature 1 decision "overlap detection uses buffered intervals ... `CANCELLED` jobs do not block" in `pipeline/decisions/feature-1-decisions.md`, as extended by Feature 2 decision D5 (a cancelled job's reservations stop counting against stock): stock availability is derived as on-hand minus reservations of non-cancelled jobs (`PartService.availableOf()`), so releasing a reservation only has to remove it from that list and the existing derivation restores stock. (b) Feature 1 decision "standard travel buffer per job is 45 minutes": consumed by NOT applying it; releasing books and frees no time, and 45 must not be hardcoded or re-implemented. Also reuses Feature 2 D10/D17-D19 (sku-keyed trimmed build; 400/404/409 `ApiError` mapping). Note: there is no `pipeline/decisions/feature-2-decisions.md`; Feature 2's decisions D1-D19 live in its spec file. |
| **In scope** | See "In scope" below (S1-S6). Summary: backend `DELETE` release by reservation id; a read endpoint to list reservations so ids can be found; an MCP `release_part` write tool requiring explicit dispatcher confirmation; a Release action on the existing parts-reservation Angular screen; the MCP `reserve_part` description updated so it no longer says it cannot be undone. |
| **Out of scope** | See "Out of scope" below. Summary: partial-quantity release, confirm/critic flow, status history or audit trail, expiry, bulk release, release by job or sku, authentication or per-user ownership, consuming stock, any change to booking/overlap logic, any database. |
| **Definition of Done** | T1-T14 below all pass; existing Feature 1 tests (`TechnicianAvailabilityServiceTest`, 14) still pass unchanged; MCP and frontend checks are run manually or by component check where no test runner exists. |

## Summary

Today a reservation made through `POST /api/parts/{sku}/reservations` can only stop counting by cancelling its job or restarting the backend. This feature adds a release path: a dispatcher finds a reservation (list), releases it by id, and the part's `available` goes up straight away. The same action is exposed as an MCP write tool and as a button on the existing Angular screen.

## Assumptions (stated, not guessed; edit before step 2)

| # | Assumption |
|---|---|
| A1 | Release means the reservation is removed from `PartService.reservations`. The trimmed `PartReservation` has no status field, so no `RELEASED` status is introduced. Consequence: releasing the same id a second time returns 404 (it no longer exists). This differs from Feature 2 R25 (release is safe to repeat), which described the full build that was removed from the code; see OQ1. |
| A2 | Release is whole-reservation only. The full quantity returns to available. Partial release is out of scope (OQ3). |
| A3 | Listing is needed: the dispatcher cannot know a reservation id otherwise (the 201 response is the only place ids appear today, and the MCP server does not persist it). Add `GET /api/reservations`, with optional query filters `sku` and `jobId`. |
| A4 | Release uses the same lock as `reserve()`, so release and reserve cannot interleave and `available` is never miscomputed. |
| A5 | Any caller may release any reservation; no authentication or ownership (consistent with Feature 2 Q2). |
| A6 | Releasing a reservation whose job is `CANCELLED` or `COMPLETED` is allowed (it still removes the record). Only the reservation id matters. |
| A7 | Reservation ids are numeric (`Long`), as in `PartReservation.id`; a non-numeric id in the path is 400 with `ApiError`. |
| A8 | Error mapping follows `DispatchController`'s existing convention: `IllegalArgumentException` -> 404, `IllegalStateException` -> 409, `InvalidBookingException` -> 400, all with an `ApiError` body. |

## In scope

- **S1 Backend release.** `DELETE /api/reservations/{id}` calls a new `PartService.release(Long id)` that, inside the existing `lock`, removes the reservation and returns it. Response 200 with the released reservation (id, sku, jobId, quantity) so the caller can show what was freed. Unknown id -> 404 `ApiError` (message names the id, e.g. `No reservation with id 99`). Non-numeric id -> 400 `ApiError`.
- **S2 Backend list.** `GET /api/reservations` returns all current reservations (id, sku, jobId, quantity), optional `?sku=` and `?jobId=` filters, in creation order. Unknown sku filter -> 404 with the same known-skus message used by `findPart`; a filter that matches nothing returns 200 with `[]`.
- **S3 Availability restored.** After a release, `GET /api/parts` and `GET /api/parts/{sku}` show `available` increased by the released quantity, with no restart. `quantityOnHand` is never changed by reserve or release.
- **S4 MCP `release_part` tool** in `mcp-server/src/index.ts`, plus a read tool or an extension so ids can be found (see OQ4; default: add `list_reservations` read tool calling S2). `release_part` takes `reservationId` and calls `DELETE /api/reservations/{id}`. It is marked as a WRITE tool and its description says to use it ONLY after the dispatcher has explicitly confirmed releasing that specific reservation (same wording pattern as `reserve_part`). Backend 404/400 are returned to the model as readable error text, as `reserve_part` does today.
- **S5 `reserve_part` description fix.** Replace "Cannot be undone through this server." with a pointer to `release_part`. No other behavioural change to `reserve_part`.
- **S6 Frontend.** On the existing `frontend/src/app/parts-reservation/` screen, show the current reservations (from S2) with a Release button per row. Clicking it calls release via `services/parts.service.ts` (HTTP stays in the service, no business logic in the component), then refreshes both the reservation list and part availability, and shows backend error messages (e.g. the 404 text) to the user. A confirm prompt before the DELETE is shown (OQ5).

## Out of scope

- **Partial-quantity release** (reduce a reservation from 4 to 1). Whole-reservation release only (OQ3).
- **Confirm / reservation critic / `HELD`-`CONFIRMED`-`REJECTED` statuses.** These were removed from the trimmed Feature 2 build on purpose; do not reintroduce them. Do not add a status field to `PartReservation`.
- **Audit trail or history of released reservations**, and "undo the release" (re-reserve is done by calling reserve again).
- **Bulk release** (all reservations for a job or sku in one call), release-by-job, release-by-sku. Release is by single reservation id.
- **Releasing automatically when a job is cancelled** (already handled by derived availability, D5); no new job-cancel operation.
- **Expiry of reservations**, low-stock alerts, reorder, restocking, consuming/deducting stock.
- **Authentication, ownership, or per-user permission checks** on release.
- **Any change to `Job`, `JobStatus`, `BookJobRequest`, booking or overlap logic**, the 45-minute buffer, `TechnicianAvailabilityService`, or the existing `reserve` rules and error messages.
- **Changing the existing MCP tools' behaviour** other than the S5 description text (`get_jobs`, `get_part_stock`, `get_technician_availability`, `reserve_part`).
- **Any real database or external service**; in-memory only.
- **Automated frontend test runner setup** (none exists in `frontend/package.json`); the frontend is checked manually, as Feature 2's R30 was.

## Definition of Done (acceptance criteria)

Seed as in Feature 2 (job 1 SCHEDULED; parts `CAP-40UF` 10, `CTR-24V` 3, `THM-STD` 0, `CMP-CLUTCH` 1, `FLT-16` 5). Each row is one pass/fail check.

| # | Given / When / Then |
|---|---|
| T1 | Given job 1 holds `FLT-16` x 2 (reservation id N) and `FLT-16` available is 3, when `DELETE /api/reservations/N`, then 200, the body contains id N, sku `FLT-16`, jobId 1, quantity 2, and `GET /api/parts/FLT-16` shows available 5 with no restart. |
| T2 | Given `DELETE /api/reservations/99999` with no such reservation, then 404 with an `ApiError` body whose message names the id, and no stock changes. |
| T3 | Given a reservation was already released, when `DELETE` is sent again for the same id, then 404 `ApiError` and available is unchanged (stock restored exactly once). |
| T4 | Given `DELETE /api/reservations/abc` (non-numeric id), then 400 with an `ApiError` body and nothing changes. |
| T5 | Given `CMP-CLUTCH` available 0 because job 1 reserved 1, when that reservation is released and job 2 reserves `CMP-CLUTCH` x 1, then the second reserve returns 201. |
| T6 | Given two reservations on the same sku, when one is released, then only that reservation's quantity is returned to available and the other still counts. |
| T7 | Given a reservation on a `CANCELLED` job, when released, then 200 and available is unchanged by the release itself (it already did not count), and the reservation no longer appears in the list. |
| T8 | Given the seed with no reservations, when `GET /api/reservations`, then 200 and `[]`. After two reserves it returns both with id, sku, jobId, quantity in creation order; after releasing one it returns only the other. |
| T9 | Given reservations for several skus and jobs, when `GET /api/reservations?sku=FLT-16` or `?jobId=1`, then only matching rows are returned; an unknown sku returns 404 `ApiError` naming the known skus; a valid filter with no matches returns 200 `[]`. |
| T10 | Given 10 concurrent threads each releasing a distinct reservation of `CTR-24V` x 1 while 10 other threads attempt to reserve, then `available` is never negative and never exceeds `quantityOnHand`, and each released id succeeds exactly once (backend service/MockMvc test). |
| T11 | Given the existing reserve behaviour, then `POST /api/parts/{sku}/reservations` status codes, bodies and error messages (including `insufficient stock for <sku>: requested <n>, available <m>`) are unchanged, `quantityOnHand` is never altered by reserve or release, and Feature 1's 14 tests still pass. |
| T12 | Given the MCP server, when the tool list is requested, then `release_part` is registered, its description contains that it WRITES and requires explicit dispatcher confirmation, and `reserve_part`'s description no longer contains "Cannot be undone". |
| T13 | Given the MCP server against a running backend, when `release_part` is called with a valid reservation id, then it returns success text including the sku and quantity returned; with an unknown id it returns the backend 404 message as error text without crashing the server. |
| T14 | Given the Angular screen against a running backend (manual or component check), when the user reserves `FLT-16` x 2 for job 1, sees it in the reservation list, clicks Release and confirms, then the row disappears and `FLT-16` availability goes from 3 back to 5 without a page reload or backend restart; a release of an already-removed reservation shows the 404 message. |

## Edge cases

| Case | Expected |
|---|---|
| Unknown or already-released id | 404 `ApiError` (T2, T3). |
| Non-numeric id | 400 `ApiError` (T4). |
| Release racing with a reserve on the same sku | Same lock; availability always consistent (T10). |
| Reservation on a cancelled job | Release allowed, record removed (T7). |
| Dispatcher does not know the id | Uses list (T8, T9; MCP `list_reservations` per OQ4). |
| Model calls `release_part` without dispatcher confirmation | Prevented by tool description wording (T12); no server-side confirmation token is added (OQ6). |
| Backend restart | Reservations are in-memory and are lost on restart regardless (unchanged). |

## Dependency matrix

| Prior decision / convention | How this feature depends on it |
|---|---|
| Feature 1: overlap detection uses buffered intervals; `CANCELLED` jobs do not block (`pipeline/decisions/feature-1-decisions.md`), extended by Feature 2 D5 | Availability stays derived from the non-cancelled reservations list, so release is just removal (S1, S3). Not otherwise touched. |
| Feature 1: standard travel buffer is 45 minutes | Not applied; release books no time. Must not hardcode or re-implement 45. |
| `pipeline/rules/overlap-checks.md` | Not triggered; no code books a technician. |
| Feature 2 D10/D17-D19 (sku route, `ApiError` mapping) | Release and list reuse the sku-keyed model and the 400/404/409 mapping convention (A8). |
| AGENTS.md conventions | Package-by-layer, constructor injection, `ResponseEntity<T>`, in-memory only; Angular HTTP in `services/`, components only render and delegate. |
| Migration safety | Additive: new methods/endpoints only. `PartReservation` fields and the existing `POST` response shape are unchanged. |

## Open questions / needs human decision

- **OQ1: Release semantics, delete vs status.** Assumed delete (A1), so a repeat release is 404. Feature 2's full-build spec (R25) said repeat release is a safe 200. Alternative: keep a `released` flag and make repeat release 200 idempotent; costs a model change and the list must hide released rows. Which is wanted?
- **OQ2: Does the DELETE response return the reservation (200 with body) or 204 no content?** Assumed 200 with body so the MCP tool and UI can report what was freed.
- **OQ3: Partial-quantity release.** Assumed out of scope. If wanted, it needs a request body (`quantity`), a rule for quantity greater than reserved (400 or 409), and a rule for releasing to zero (remove record?).
- **OQ4: How should the MCP find ids?** Assumed a new read tool `list_reservations` (optional `sku`, `jobId`) calling S2. Alternative: add reservations to `get_part_stock` output. Note the spec lists only one new write tool as requested; the extra read tool is my assumption.
- **OQ5: Should the UI ask for a confirm click before releasing?** Assumed yes (a browser confirm dialog) to mirror the MCP confirmation requirement.
- **OQ6: Is tool-description wording enough for "explicit dispatcher confirmation" in MCP?** Assumed yes, matching how `reserve_part` does it today. A stronger option (a required `confirmed: true` argument rejected by the server when absent) would be a small addition but would make `release_part` differ from `reserve_part`.

## Artifacts this feature touches

Built by the developer agent (assumptions A1-A8 and OQ1-OQ6 accepted as written; see `pipeline/decisions/feature-3-decisions.md`). Files changed: `PartService.java`, `DispatchController.java`, `mcp-server/src/index.ts`, `mcp-server/src/client.ts` (DELETE method), `frontend/src/app/services/parts.service.ts`, `frontend/src/app/parts-reservation/parts-reservation.component.{ts,html}`. Originally expected:

- Backend: `service/PartService.java` (`release`, list with filters), `controller/DispatchController.java` (`DELETE /api/reservations/{id}`, `GET /api/reservations`).
- MCP: `mcp-server/src/index.ts` (`release_part`, optionally `list_reservations`, `reserve_part` description).
- Frontend: `frontend/src/app/services/parts.service.ts`, `frontend/src/app/parts-reservation/` (component ts/html/css), possibly `models/`.
- Untouched: `Job`, `JobStatus`, `BookJobRequest`, `TechnicianAvailabilityService`, `JobController`.
