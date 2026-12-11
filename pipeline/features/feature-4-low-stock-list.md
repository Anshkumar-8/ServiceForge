# Feature 4 — Low-Stock Parts List

| Field | Value |
|---|---|
| **Status** | Candidate-built / in progress. Spec only; awaiting human review of the assumptions (A1-A8) and open questions (OQ1-OQ4) before the developer step. |
| **One-line intent** | Let a dispatcher list, on demand, the parts whose available quantity (on hand minus active reservations) is at or below a threshold they supply. |
| **Depends on** | Feature 2 decision **D3 "Availability"** in `pipeline/decisions/feature-2-decisions.md`: `availableOf` = on hand minus `HELD`/`CONFIRMED` reservations whose job is not `CANCELLED`; `REJECTED`/`RELEASED` rows do not count; on-hand is never decremented. This feature compares the threshold against that derived `available` value, never against `quantityOnHand`, and must reuse `PartService.availableOf()` rather than recompute it. Also reuses Feature 2 decision **D1** (row shape of `GET /api/parts`: `id, sku, name, quantityOnHand, stock, available`) and Feature 3 decision **D2** (availability stays derived; release restores stock, so a release immediately changes what this list returns). Error bodies follow Feature 2 decisions **D10** and **D17** (`ApiError` for 400, no Spring default body). The real classes are `PartService`, `PartReservation`, `DispatchController`, `ReservationController` (Feature 2 decision D15). Feature 1's "standard travel buffer is 45 minutes" decision is consumed by NOT applying it: nothing here books time. |
| **In scope** | See "In scope" below (S1-S4). Summary: one new read-only endpoint `GET /api/parts/low-stock?threshold=N` in `DispatchController`, backed by a read-only `PartService` method, returning every part with `available <= N`. |
| **Out of scope** | See "Out of scope" below. Summary: alerts or notifications of any kind, reorder/purchasing/restocking, any stock or reservation change, a default or stored threshold, per-part reorder points, pagination, MCP tool, Angular screen, any change to Feature 1, 2 or 3 behaviour, any database. |
| **Definition of Done** | L1-L14 below all pass as automated backend tests (MockMvc and/or service tests), and the existing Feature 1, 2 and 3 backend tests still pass unchanged. |

## Summary

A dispatcher asks "what is running low?" by calling `GET /api/parts/low-stock?threshold=N`. The backend computes each part's current `available` (on hand minus active reservations, per Feature 2 D3) and returns the parts at or below N. It is a pure query: the same call twice with no changes in between returns the same answer, and nothing in the system changes because of it.

## How this differs from Feature 2's "low-stock alerts" (out of scope there)

Feature 2 excluded "low-stock alerts". This feature is not an alert. It is a read-only list that exists only when a person calls it with a threshold of their choosing.

| | Low-stock alerts (still out of scope) | This feature |
|---|---|---|
| Trigger | The system notices stock fell and pushes something | A dispatcher calls the endpoint |
| State | Needs a stored threshold / reorder point per part, and "already alerted" memory | None. The threshold is a request parameter, used once, never stored |
| Side effects | Sends or records a notification | None. No writes anywhere |
| Follow-on action | Reorder / purchasing / restocking | None. Nothing is ordered and no quantity is changed |

## Assumptions (stated, not guessed; edit before step 2)

| # | Assumption |
|---|---|
| A1 | "At or below" is inclusive: a part is returned when `available <= threshold`. |
| A2 | The comparison uses derived `available` (Feature 2 D3), not `quantityOnHand`. A part with 10 on hand and 9 held has available 1 and is returned for `threshold=1`. |
| A3 | `threshold` is required. A missing `threshold` is 400 (no hidden default, so the caller always states what "low" means). |
| A4 | `threshold` must be digits only (`[0-9]+`, no sign, no spaces, no decimal point), a whole number `>= 0` that fits in an `int`. So `+3` and `-0` are 400, and `00` is accepted as 0 (design review, C3). Non-numeric (`abc`, `1.5`, empty), negative, or out-of-range values are 400 with an `ApiError` body. `0` is valid and returns parts with nothing available. |
| A5 | Parts with `available` 0 are included (they are the lowest stock, not "no longer running low"). |
| A6 | Each returned row has the same shape as a `GET /api/parts` row (Feature 2 D1): `id, sku, name, quantityOnHand, stock, available`. No new fields. |
| A7 | Order is ascending by `available`, ties broken by ascending part `id`, so the most urgent part is first and the output is deterministic. |
| A8 | No matching parts is 200 with `[]`, not 404. The route is `/api/parts/low-stock`; a literal path segment takes precedence over `/api/parts/{sku}`, so `GET /api/parts/{sku}` for real skus is unaffected. A sku literally named `low-stock` could not be fetched, and none exists in the seed. |

## In scope

- **S1 Endpoint.** `GET /api/parts/low-stock?threshold=N` in `DispatchController`, returning 200 with a JSON array (A6, A7).
- **S2 Service query.** A new read-only method on `PartService` that computes `available` via the existing `availableOf()` for every part, filters `available <= threshold`, and sorts per A7. It takes the same `lock` as other reads of reservation state so the result is a consistent snapshot while a reserve or release runs. It does not write.
- **S3 Validation.** Missing, non-numeric, non-integer, negative or out-of-range `threshold` returns 400 with an `ApiError` body (A3, A4), not Spring's default error body and not a 500.
- **S4 Consistency with live stock.** The list reflects the current state with no restart: after a reserve it can gain a part; after a release or a job cancel (Feature 2 D5) it can lose one.

## Out of scope

- **Alerts or notifications** of any kind (email, push, log-and-notify, dashboard badge), and any scheduled or background check. On-demand only.
- **Reorder, purchasing, restocking, or any quantity change.** Neither `quantityOnHand` nor any reservation is created, changed, confirmed, released or deleted by this endpoint.
- **A stored, default, or per-part threshold / reorder point.** The threshold lives only in the request. No config property, no field on `Part`.
- **Changes to existing endpoints.** `GET /api/parts`, `GET /api/parts/{sku}`, `POST /api/parts/{sku}/reservations`, `GET`/`DELETE /api/reservations`, and the `ReservationController` routes keep their status codes, bodies and messages.
- **Changes to the `available` derivation** (`availableOf`), the `Part` or `PartReservation` models, `Job`, `JobStatus`, `BookJobRequest`, booking or overlap logic, `TechnicianAvailabilityService`, or the 45-minute buffer. Do not apply, re-implement or hardcode 45.
- **Pagination, sorting or filter parameters** other than `threshold` (no `sku`, `name`, `limit`, `sort`).
- **An MCP tool** in `mcp-server/` and **an Angular screen or widget** for this list. Backend only. A later feature may add them.
- **Authentication or per-user filtering**, **per-warehouse or per-technician stock**, any real database or external service.

## Definition of Done (acceptance criteria)

Seed: parts `CAP-40UF` (id 1) on hand 10, `CTR-24V` (id 2) 3, `THM-STD` (id 3) 0, `CMP-CLUTCH` (id 4) 1, `FLT-16` (id 5) 5; job 1 and job 2 `SCHEDULED`; no reservations. Each row is one pass/fail check.

| # | Given / When / Then |
|---|---|
| L1 | Given the seed, when `GET /api/parts/low-stock?threshold=3`, then 200 and exactly three parts in this order: `THM-STD` (available 0), `CMP-CLUTCH` (1), `CTR-24V` (3). Each row has `id, sku, name, quantityOnHand, stock, available`. |
| L2 | Given the seed, when `threshold=3`, then `CTR-24V` (available exactly 3) is included and `FLT-16` (5) is not: the boundary is inclusive. With `threshold=2`, `CTR-24V` is absent. |
| L3 | Given job 1 reserves `CAP-40UF` x 9 (on hand 10, available 1), when `threshold=1`, then `CAP-40UF` is returned with `quantityOnHand` 10 and `available` 1. With `threshold=0` in the same state, `CAP-40UF` is not returned. This proves `available`, not on-hand, is compared. |
| L4 | Given the seed, when `threshold=0`, then 200 and only `THM-STD` (available 0). |
| L5 | Given the seed, when `threshold=1000`, then all five parts are returned in order `THM-STD`, `CMP-CLUTCH`, `CTR-24V`, `FLT-16`, `CAP-40UF` (ascending `available`, then ascending `id`). |
| L6 | Given `FLT-16` reserved x 4 (available 1, tying with `CMP-CLUTCH` at 1), when `threshold=1`, then `THM-STD`, `CMP-CLUTCH` (id 4), `FLT-16` (id 5) appear in that order: equal `available` sorts by lower `id` first. |
| L7 | Given job 1 holds `FLT-16` x 4 so `FLT-16` is listed for `threshold=1`, when that reservation is released (`DELETE /api/reservations/{id}`), then the same query no longer lists `FLT-16`, with no restart. |
| L8 | Given job 1 holds `FLT-16` x 4 (listed for `threshold=1`), when job 1's status is set `CANCELLED` directly on the store (Feature 2 D14), then the same query no longer lists `FLT-16` (Feature 2 D3/D5). |
| L9 | Given `FLT-16` rows in status `RELEASED` or `REJECTED`, then they do not reduce `available`; a `HELD` or `CONFIRMED` row of a non-cancelled job does (checked by whether `FLT-16` appears for `threshold=1`). |
| L10 | Given `threshold` is missing, or `abc`, or `1.5`, or empty (`threshold=`), or `-1`, or `99999999999`, when called, then 400 with an `ApiError` body whose message names `threshold`; never Spring's default error body or a 500. Nothing changes. |
| L11 | Given the threshold forms `+3`, `00` and `-0`, when called, then each returns either 200 (parses as a whole number >= 0) or 400 `ApiError`; the test records which, so the developer's parser choice is pinned and does not drift (see OQ4). |
| L12 | Given a state where every part's `available` exceeds the threshold (test setup: a service or MockMvc test with a store whose `THM-STD` and all other parts have stock above N, since the standard seed always has a part at 0), when called with threshold N, then 200 with `[]`, not 404. |
| L13 | Given the endpoint is called repeatedly, then `GET /api/parts` and `GET /api/reservations` are identical before and after (`quantityOnHand`, `available`, reservation list unchanged). `POST`, `PUT` and `DELETE` to `/api/parts/low-stock` return 405 (or 404) and change nothing. |
| L14 | Given the existing behaviour, then `GET /api/parts` and `GET /api/parts/FLT-16` return their previous bodies, `POST /api/parts/{sku}/reservations` keeps its status codes and messages, and the existing Feature 1 (14), Feature 2 and Feature 3 backend tests pass unchanged. |

## Edge cases

| Case | Expected |
|---|---|
| Part exactly at the threshold | Included (L2). |
| Part with available 0 | Included (A5, L4). |
| Large on hand but mostly reserved | Included, judged by available (L3). |
| Threshold 0 | Valid; parts with nothing available (L4). |
| No part matches | 200 `[]` (L12). |
| Reserve, release or job cancel happens between two calls | Second call reflects it (L7, L8). |
| Bad or missing threshold | 400 `ApiError` (L10). |
| Concurrent reserve while listing | Snapshot under the `PartService` lock; never negative or on-hand-based. |
| Backend restart | Reservations are in-memory, so the list reverts to seed (unchanged behaviour). |

## Dependency matrix

| Prior decision / convention | How this feature depends on it |
|---|---|
| Feature 2 D3: availability = on hand minus `HELD`/`CONFIRMED` of non-cancelled jobs (`pipeline/decisions/feature-2-decisions.md`) | The only quantity compared against the threshold (A2, L3, L8, L9). Reused through `availableOf()`, not recomputed. |
| Feature 2 D1: `GET /api/parts` row shape | Reused for each returned row (A6). |
| Feature 2 D10 / D17: `ApiError` for 400, no Spring default body | Reused for bad `threshold` (S3, L10). |
| Feature 3 D2: availability stays derived; release restores stock | A release changes this list immediately (L7). |
| Feature 1: 45-minute travel buffer; overlap rule (`pipeline/rules/overlap-checks.md`) | Not applied and not triggered; no booking code is touched. |
| AGENTS.md conventions | Package-by-layer, constructor injection, `ResponseEntity<T>`, in-memory only. |
| Migration safety | Purely additive: one new route and one new read-only service method. No model or existing contract changes. |

## Open questions / needs human decision

- **OQ1:** Should `threshold` be required (assumed, A3) or default to something (for example 5)? Assumed required so "low" is never a hidden number.
- **OQ2:** Should results include the reserved quantity (`reserved = quantityOnHand - available`)? Assumed no; the row shape is exactly Feature 2 D1 (A6).
- **OQ3:** Is a sort order wanted other than most-urgent-first (A7)? Assumed no.
- **OQ4:** Forms like `+3`, `00`, `-0` (L11) are left to the developer's parser and pinned by a test; say so now if a stricter rule is wanted.

## Artifacts this feature touches

Developer step (done): `backend/src/main/java/com/serviceforge/service/PartService.java` (added `listLowStock(int)` and a `Comparator` import; no existing method changed) and `backend/src/main/java/com/serviceforge/controller/DispatchController.java` (added `getLowStockParts` for `GET /api/parts/low-stock`; no existing method changed). Tests are still to be added by the tester agent.

Filled in by the developer and tester agents. Originally expected: `backend/.../service/PartService.java` (new read-only method), `backend/.../controller/DispatchController.java` (new `GET /api/parts/low-stock`), and new backend tests. Untouched: `Job`, `JobStatus`, `BookJobRequest`, `TechnicianAvailabilityService`, `JobController`, `ReservationController`, `mcp-server/`, `frontend/`.
