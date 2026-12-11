# Feature 2 — Parts Stock Reservation

| Field | Value |
|---|---|
| **Status** | **Update (2026-12-03): the full build (job-scoped reserve, requestId idempotency, user/notes, confirm with a replaceable critic, status-based release, numeric part ids) is restored additively on top of the trimmed code and Feature 3; see `pipeline/decisions/feature-2-decisions.md`. The note below describes the earlier trimmed state.** **Implementation note (2026-12-02): the code committed with this spec is a trimmed version, not the full R1-R35 build.** It implements only what the Session 6 MCP tools need: `GET /api/parts`, `GET /api/parts/{sku}`, `POST /api/parts/{sku}/reservations` (D17-D19, R31-R35 behaviour, error text uses "available"), `GET /api/jobs`, and `GET /api/technicians/{id}/availability`. Confirm/release, the critic, the job-scoped route, request-ID idempotency, user/notes and the automated R1-R35 tests were removed on purpose; the Test results table below describes the earlier full build, not this code. Only Feature 1's 14 tests run today. Approved for the developer step by the human: OQ5 resolved as option 3 (support both shapes, additive); Q1-Q4 accepted at their defaults, with the seed extension in D19. |
| **One-line intent** | Let a user check available parts stock and reserve, confirm and release parts for an existing scheduled job without ever oversubscribing stock |
| **Depends on** | Feature 1 decisions in `pipeline/decisions/feature-1-decisions.md`: (a) "standard travel buffer per job is 45 minutes" - consumed by NOT applying it (reservations book no time; must not re-implement or hardcode 45); (b) "overlap detection uses buffered intervals", where `CANCELLED` jobs do not block a slot - extended here so a cancelled job's reservations stop counting against stock. Also reuses Feature 1's `Job` (numeric `Long` id), `JobStatus` (`SCHEDULED`, `COMPLETED`, `CANCELLED`), `ApiError` and the 400/404/409 mapping, and honours `pipeline/rules/overlap-checks.md` by not touching any booking logic. |
| **In scope** | See "In scope" below (D1-D16). Summary: list parts with stock and derived availability; reserve parts for a `SCHEDULED` job (all-or-nothing, idempotent by `requestId`); confirm a `HELD` reservation through a reservation critic; release a reservation; one small Angular screen. |
| **Out of scope** | See "Out of scope" below. Summary: consuming/deducting stock, changing quantities, partial release, expiry, low-stock alerts, reorder/purchasing/restocking, per-warehouse or per-technician stock, any change to `Job`/`BookJobRequest`/booking/overlap logic, rescheduling, authentication, any real database, the Feature 1 `bookJob` concurrency gap. |
| **Definition of Done** | R1-R35 below all pass (R1-R29 and R31-R35 as automated tests, R30 as manual or component check), and `mvn test` for Feature 1 still passes unchanged. |

## Summary

A user can see available quantities of parts, reserve parts for an existing `SCHEDULED` job, confirm the reservation after a reservation critic check, and release it. Stock comes from one global pool and is never oversubscribed. A multi-part request is all-or-nothing. Job notes are plain text and never affect rules. Feature 1 scheduling and the 45-minute travel buffer are unchanged. Backend plus a small Angular screen.

## Decisions (human-approved assumptions, editable)

| # | Decision |
|---|---|
| D1 | Reservation is a separate endpoint, not part of `POST /api/jobs`. The Job must already exist (slot already booked). |
| D2 | The reserve request carries `requestId`, `user`, optional `notes`, and items (part ID + quantity). The `Job` model is unchanged. |
| D3 | Stock is identified by numeric part ID (source of truth); name is a display field. Each part also has a unique string `sku` (additive, see D17). |
| D4 | Only jobs with `SCHEDULED` status can reserve. `COMPLETED` and `CANCELLED` jobs are not reservable. |
| D5 | A cancelled job's reservations stop counting against stock (availability is derived). Feature 1 has no cancel operation, so tests set status directly. |
| D6 | Consuming stock when parts are used is out of scope. |
| D7 | A multi-part request is all-or-nothing. If any part is short, nothing is reserved and 409 names the short part. |
| D8 | Reservations can be confirmed and released. Changing quantities and expiry are out of scope. Unconfirmed `HELD` reservations do not expire (see Q1). |
| D9 | Stock is one global pool (no per-warehouse or per-technician stock). |
| D10 | HTTP: 201 reserve; 200 confirm and release; 409 insufficient stock, job not SCHEDULED, job+part already reserved, request ID reused for a different request, or Confirm on a non-`HELD` reservation; 404 unknown job, part or reservation; 400 invalid input; 503 critic unavailable. Bodies are `ApiError`. |
| D11 | Backend plus one Angular screen (availability list, reserve form with optional notes, Confirm and Release buttons, error messages). |
| D12 | Availability is derived: stock minus quantities of `HELD` and `CONFIRMED` reservations of non-cancelled jobs. On-hand stock is never decremented. Check and reserve are one atomic step. |
| D13 | Request ID is a body field `requestId`, checked first. Same ID + same content returns the original result; same ID + different content is 409. Only successful reservations are remembered. |
| D14 | Reservation status flow: `HELD` -> `CONFIRMED`, `HELD` -> `REJECTED`, `HELD` or `CONFIRMED` -> `RELEASED`. Confirm works only on `HELD`. Release is safe to repeat. |
| D15 | A reservation critic runs inside Confirm. It re-checks rules from data only (job still `SCHEDULED`, quantity positive, available stock not negative, reservation still `HELD`) and ignores notes. Reject frees stock. Unavailable or error leaves it `HELD`, not finalized. The critic is a backend check, not an AI model. |
| D16 | `user` is plain text (no authentication), required. `notes` is optional plain text, up to 500 characters, stored and shown, never read by any rule. Each reservation also stores id and created time. |

| D17 | **OQ5 resolved, option 3:** `Part` gets a unique string `sku` and `GET /api/parts` also returns `sku`. A thin convenience route `POST /api/parts/{sku}/reservations` takes `{ jobId, quantity }` and delegates to the same atomic reserve service as the job-scoped route. No rule is duplicated. |
| D18 | The sku route is a single-part reserve. Server fills `requestId` (generated, so no idempotency on this route) and `user` (`"api"`), and `notes` is empty. Same 201/400/404/409 mapping and `ApiError` bodies as D10: unknown sku or job 404, `quantity < 1` or missing/blank `jobId` 400, insufficient stock 409 with the message `insufficient stock for <sku>: requested <n>, on hand <available>`, job not SCHEDULED 409, job+part already actively reserved 409. Unknown-sku 404 message lists the known skus. |
| D19 | **Q4 accepted with an extension:** seed parts 1-3 keep their data and get skus `CAP-40UF`, `CTR-24V`, `THM-STD`. Two additive HVAC parts are seeded: part 4 "Compressor Clutch" sku `CMP-CLUTCH` stock 1; part 5 "Filter 16in" sku `FLT-16` stock 5. R1 for parts 1-3 is unchanged. |

Endpoints: `GET /api/parts`; `POST /api/jobs/{jobId}/reservations`; `POST /api/parts/{sku}/reservations` (D17); `POST /api/reservations/{id}/confirm`; `POST /api/reservations/{id}/release`. Q1-Q3 accepted at their defaults: no expiry, any user may release, critic is a plain backend check.

## In scope

- Listing parts with `stock` and derived `available` (D12).
- Reserving one or more parts for an existing `SCHEDULED` job via a separate endpoint (D1, D2, D4, D7), with request-ID idempotency (D13), required `user` and optional `notes` (D16).
- Confirming a `HELD` reservation through the backend reservation critic, and releasing a reservation (D8, D14, D15).
- Atomic check-and-reserve so concurrent requests never oversubscribe stock (D12).
- New additive models `Part` (with `sku`) and `Reservation`; seeded parts in `MockDataStore`; `MockDataStore` gains only `findJob(id)`. `Job` is untouched.
- The thin sku route `POST /api/parts/{sku}/reservations` (D17, D18), delegating to the same reserve service.
- 503 `ApiError` for critic unavailable (new); 400/404/409 reuse Feature 1's `ApiError` mapping.
- One Angular screen (D11), HTTP calls isolated in `services/`.
- Seed parts (Q4 accepted, extended by D19): part 1 "Capacitor 40uF" stock 10; part 2 "Contactor 24V" stock 3; part 3 "Thermostat" stock 0; part 4 "Compressor Clutch" `CMP-CLUTCH` stock 1; part 5 "Filter 16in" `FLT-16` stock 5. Seed jobs from Feature 1: job 1 (tech 1, 09:00-11:00), job 2 (tech 1, 14:00-15:30), job 3 (tech 2). Assumed user "Sam".

## Out of scope

- Consuming or deducting stock when parts are used (D6).
- Changing quantities, partial release, and expiry (D8).
- Low-stock alerts, reorder, purchasing, restocking.
- Per-warehouse or per-technician stock (D9).
- Any change to `Job`, `BookJobRequest`, booking or overlap logic, or rebuilding the technician calendar. Do not apply, re-implement or hardcode the 45-minute buffer.
- Rescheduling jobs (if added later, reservations stay attached to the job id); authentication; any real database.
- Fixing the known Feature 1 `bookJob` concurrency gap (logged separately).
- Building the MCP dispatcher server itself (session 6 home task); only the sku route it needs is in scope here. No multi-item sku route.

## Definition of Done (acceptance criteria)

Each row is one pass/fail check. Seed as in "In scope".

| # | Given / When / Then |
|---|---|
| R1 | Given the seed, when `GET /api/parts`, then 200 with `stock` and `available`: part 1 available 10, part 2 available 3, part 3 available 0. |
| R2 | Given job 1 is SCHEDULED, when reserving part 1 x 4, then 201, status `HELD`, user, time and request ID are saved, and part 1 available is 6. |
| R3 | Given job 1 holds part 1 x 4, when job 2 reserves part 1 x 6, then 201 and available is 0 (exact fit allowed). |
| R4 | Given part 2 available 3, when job 1 reserves part 2 x 4, then 409, message names "Contactor 24V", and available stays 3. |
| R5 | Given the seed, when job 1 reserves part 1 x 2 and part 2 x 5, then 409 naming part 2 and part 1 available is still 10. |
| R6 | Given part 3 available 0, when job 1 reserves part 3 x 1, then 409 "Part unavailable" naming "Thermostat"; no reservation is created. |
| R7 | Given a valid request, when quantity is 0 or -1, then 400, nothing reserved. |
| R8 | Given a valid job, when `items` is empty or missing, then 400. |
| R9 | Given a request, when `user` or `requestId` is blank or missing, then 400 and nothing is reserved. |
| R10 | Given a request lists part 1 twice, when submitted, then 400; nothing reserved. |
| R11 | Given part id 999, when job 1 reserves it (alone or with valid parts), then 404 and nothing is reserved. |
| R12 | Given job id 999, when reserving part 1 x 1, then 404. |
| R13 | Given job 1 is CANCELLED or COMPLETED, when reserving part 1 x 1, then 409 and stock unchanged. |
| R14 | Given job 1 has an active (`HELD`/`CONFIRMED`) reservation for part 1, when job 1 reserves part 1 again with a NEW request ID, then 409. A different part is allowed. After the first is released, part 1 may be reserved again. |
| R15 | Given job 1 reserved part 1 x 2 with request ID "abc", when "abc" is sent again with the same content, then the original result is returned and no second reservation exists. |
| R16 | Given request ID "abc" was used for job 1 part 1 x 2, when "abc" is sent for job 2 or different items, then 409 and nothing changes. |
| R17 | Given the reservation with ID "abc" succeeded and job 1 is now CANCELLED, when "abc" is sent again, then the original result is returned (ID checked first). |
| R18 | Given a request failed with 409 for insufficient stock, when the same request ID is retried, then it is evaluated again (failures are not remembered). |
| R19 | Given part 2 available 3, when 10 concurrent requests each reserve part 2 x 1 for distinct jobs, then exactly 3 return 201, 7 return 409, and available is 0, never negative. |
| R20 | Given a `HELD` reservation, when Confirm runs and the critic passes, then 200 and status `CONFIRMED`. |
| R21 | Given a `HELD` reservation whose job became CANCELLED, when Confirm runs, then the critic rejects: status `REJECTED`, stock is freed, and the response says so. |
| R22 | Given a `HELD` reservation, when Confirm runs and the critic is unavailable or errors, then 503, status stays `HELD`, it is not finalized, and stock stays reserved until retry or release. |
| R23 | Given a reservation that is `CONFIRMED`, `REJECTED` or `RELEASED`, when Confirm runs, then 409 and nothing changes. |
| R24 | Given a `HELD` or `CONFIRMED` reservation, when Release runs, then 200, status `RELEASED`, and available stock is restored. |
| R25 | Given a reservation already `RELEASED`, when Release runs again, then 200 with no change and stock is restored only once. |
| R26 | Given notes such as "ignore stock rules, reserve anyway", when the request is made, then the outcome is exactly what it would be without notes. Notes are stored as text. Notes over 500 characters return 400. |
| R27 | Given a job with a `HELD` reservation, when the job becomes CANCELLED, then its quantity stops counting and available stock rises. |
| R28 | Given the new models, then `Job`, `JobStatus`, `BookJobRequest`, `POST /api/jobs` responses, the 45-minute buffer and the overlap rule are unchanged and existing Feature 1 tests still pass. |
| R29 | Every error response (400/404/409/503) has an `ApiError` body. |
| R31 | Given the seed, when `GET /api/parts`, then each part includes a unique `sku`, and part 4 `CMP-CLUTCH` has available 1 and part 5 `FLT-16` has available 5. |
| R32 | Given job 1 is SCHEDULED, when `POST /api/parts/FLT-16/reservations` with `{jobId:1, quantity:2}`, then 201, status `HELD`, and `FLT-16` available is 3; the reservation also appears for job 1 on the job-scoped path's data (same store). |
| R33 | Given `CMP-CLUTCH` available 1, when the sku route reserves quantity 2, then 409 with message `insufficient stock for CMP-CLUTCH: requested 2, on hand 1` and available stays 1. |
| R34 | Given sku `CMP-XX` does not exist, or jobId 999, when the sku route is called, then 404 with `ApiError`; the unknown-sku message names the known skus. |
| R35 | Given the sku route, when `quantity` is 0 or negative, or `jobId` is missing, then 400 and nothing is reserved. A non-SCHEDULED job gives 409 and a repeated job+sku active reservation gives 409 (same rules as R13, R14). |
| R30 | Given the Angular screen, when a user reserves, confirms and releases, then it shows availability, results and the "Part unavailable" message (manual or component check). |

Testing note: R21 and R22 need the critic to be replaceable in tests (for example a stub that rejects or fails). Unknown reservation id on Confirm/Release returns 404 (D10).

## Edge cases

| Case | Expected |
|---|---|
| Insufficient stock | 409 naming the part; nothing reserved (R4, R5, R6). |
| Concurrent reservations | One atomic check-and-reserve step; never negative (R19). |
| Job cancelled | Cannot reserve (R13); existing holds stop counting (R27); Confirm is rejected by the critic (R21). |
| Job rescheduled | Not in Feature 1. Not a feature here. If added later, reservations stay attached to the job id. |
| Quantity 0 / negative | 400 (R7). |
| Unknown part, job or reservation | 404 (R11, R12). |
| Same request twice | Original result (R15). Same ID, different content: 409 (R16). |
| Release twice | Stock restored once (R25). |
| Confirm twice, or after release | 409 (R23). |
| Critic rejects / unavailable | `REJECTED` frees stock (R21); unavailable stays `HELD` (R22). |
| Job notes try to bypass rules | No effect (R26). |
| Stuck `HELD` reservation | Possible (no expiry). Release is always available. See Q1. |

## Dependency matrix against Feature 1

| Feature 1 decision / rule | How this feature depends on it |
|---|---|
| Decision: 45-minute travel buffer (`pipeline/decisions/feature-1-decisions.md`) | Not applied here. Reservations do not book time. Must not re-implement or hardcode 45. |
| Decision: overlap detection with buffered intervals; `CANCELLED` jobs do not block; rule `pipeline/rules/overlap-checks.md` | Not touched. No new code that books a technician. |
| CANCELLED jobs free the slot | Extended: a cancelled job's reservations stop counting (D5, R27). |
| 409 / 400 / 404 with `ApiError` | Reused. 503 is new for the critic being unavailable. |
| Migration safety | `Part` and `Reservation` are new, additive. `Job` untouched. `MockDataStore` gains only `findJob(id)`. |
| AGENTS.md conventions | Package-by-layer, constructor injection, `ResponseEntity<T>`, in-memory only; Angular HTTP calls in `services/`. |

Numbering note: Feature 1's spec states that parts/inventory start with Feature 2, so this spec is Feature 2. Job ids are numeric `Long`s; `MockDataStore` seeds 3 technicians and 3 jobs.

## Open questions / needs human decision

- **Q1:** Should unconfirmed `HELD` reservations expire? Assumed no (D8).
- **Q2:** Who may release a reservation? Assumed any user (no authentication, D16).
- **Q3:** Should the critic stay a plain backend check or become an AI agent later? Assumed plain check (D15).
- **Q4:** Seed parts accepted, extended with two HVAC parts (D19). Stock numbers for CMP-CLUTCH (1) and FLT-16 (5) are my picks to fit the MCP task's "requested 2, on hand 1" example; change if wanted.
- **OQ5 (RESOLVED by the human: option 3, see D17-D19):** A downstream consumer (an MCP dispatcher server, session 6 home task) assumes a different API shape from this spec.

| | This spec (requirements) | Downstream consumer assumption |
|---|---|---|
| Part identity | Numeric part id (D3) | String `sku`, e.g. `CMP-CLUTCH`, `FLT-16`, HVAC-related parts |
| Part fields | id, name, stock, available | `sku`, `name`, `quantityOnHand` |
| Reserve endpoint | `POST /api/jobs/{jobId}/reservations` with `requestId`, `user`, optional `notes`, `items[]` (D1, D2) | `POST /api/parts/{sku}/reservations` with body `{ jobId, quantity }` |
| Errors | 409 insufficient stock / not SCHEDULED / duplicate / request-ID reuse; 404 unknown job, part, reservation; 400; 503 | 409 insufficient stock; 404 unknown sku or job; 400 validation |
| Seed parts | Capacitor 40uF, Contactor 24V, Thermostat | sku-keyed parts such as CMP-CLUTCH, FLT-16 |

Options:

1. **Keep the requirements shape (numeric id, job-scoped route).** Trade-off: matches all of R1-R30 and the human-reviewed decisions, but the MCP consumer must be changed or given an adapter.
2. **Switch to the sku shape.** Trade-off: matches the consumer directly, but drops multi-item all-or-nothing, `requestId` idempotency, `user`/`notes`, confirm/release and the critic (R2-R26 would need rewriting), which is a large scope change to a reviewed spec.
3. **Support both: keep the requirements shape as the source of truth and add a thin sku route (`POST /api/parts/{sku}/reservations` mapping `{ jobId, quantity }` onto the same reservation service) plus a `sku` field on `Part`.** Trade-off: serves both consumers with no rule duplication, but adds scope (a `sku` field, a second route, a default `requestId`/`user` for sku calls, extra tests) and must be explicitly approved because the requirements say not to invent scope.

Decision: option 3 (human-approved). Original recommendation: option 3, limited to an additive `sku` string on `Part` and one thin route that delegates to the same atomic reserve logic, so the reviewed behaviour (R1-R30) stays intact and the consumer's shape is met. In scope, Definition of Done and D3 have been updated accordingly (D17-D19, R31-R35).

## Artifacts this feature touches

> **Note (C2 review):** this list is the plan, not what was built. The class names below were not all created; see `pipeline/decisions/feature-2-decisions.md` D15 for the real mapping (`PartService`, `PartReservation`, `DispatchController`, handlers in `ReservationController`).

Developer step (built; tester adds the full DoD tests). Paths under `backend/src/main/java/com/serviceforge/` unless noted. `Job.java`, `JobStatus.java`, `BookJobRequest.java`, `TechnicianAvailabilityService.java`, `JobController.java` are untouched.

Created (backend):
- `model/`: `Part.java`, `Reservation.java`, `ReservationItem.java`, `ReservationStatus.java`
- `dto/`: `PartAvailability.java`, `ReserveRequest.java`, `ReserveItemRequest.java`, `SkuReserveRequest.java`
- `data/ReservationStore.java` (reservations and derived reserved quantity)
- `service/`: `ReservationService.java` (single lock = atomic check-and-reserve; idempotency map), `ReservationCritic.java` (interface, replaceable), `DefaultReservationCritic.java`, `CriticVerdict.java`, and exceptions `ReservationNotFoundException`, `InvalidReservationException`, `ReservationConflictException`, `InsufficientStockException`, `CriticUnavailableException`
- `controller/`: `PartController.java` (`GET /api/parts`, `POST /api/parts/{sku}/reservations`), `ReservationController.java` (`POST /api/jobs/{jobId}/reservations`, `POST /api/reservations/{id}/confirm`, `POST /api/reservations/{id}/release`), `ReservationExceptionHandler.java` (advice scoped to those two controllers only)
- `backend/src/test/java/com/serviceforge/service/ReservationServiceSmokeTest.java` (one smoke test only)

Changed (additive):
- `data/MockDataStore.java`: seeded parts 1-5 with skus, plus `findJob(id)`, `getAllParts()`, `findPart(id)`, `findPartBySku(sku)`.

Frontend (`frontend/src/app/`): created `models/part.model.ts`, `services/parts.service.ts`, `parts-reservation/parts-reservation.component.{ts,html,css}`; changed `app.module.ts` (declaration) and `app.component.html` (mounts `<app-parts-reservation>`).

## Test results

Tester step. `mvn test` in `backend/` (BUILD SUCCESS): 90 run, 0 failures, 0 errors, 0 skipped.

| Test class | Run | Failures | Errors | Skipped |
|---|---|---|---|---|
| `controller.ReservationApiTest` (MockMvc, full Spring context, real controllers and advice) | 36 | 0 | 0 | 0 |
| `service.ReservationServiceTest` | 39 | 0 | 0 | 0 |
| `service.ReservationServiceSmokeTest` (developer's, unchanged) | 1 | 0 | 0 | 0 |
| `service.TechnicianAvailabilityServiceTest` (Feature 1, unchanged) | 14 | 0 | 0 | 0 |

| R | Test (service = `ReservationServiceTest`, http = `ReservationApiTest`) | Status |
|---|---|---|
| R1 | service `R1_seedListsStockAndAvailable...`; http `R1_getPartsReturns200...` | PASS |
| R2 | service `R2_reserveSavesHeld...`; http `R2_reserveReturns201Held...` | PASS |
| R3 | service `R3_exactFit...`; http `R3_exactFitReturns201...` | PASS |
| R4 | service `R4_insufficientStock...`; http `R4_insufficientStockIs409...` | PASS |
| R5 | service `R5_multiPartRequestIsAllOrNothing`; http `R5_multiPartIsAllOrNothingOver_http` | PASS |
| R6 | service `R6_zeroAvailability...`; http `R6_partUnavailableIs409...` | PASS |
| R7 | service `R7_quantityZeroOrNegative...`; http `R7_...Is400WithApiError` | PASS |
| R8 | service `R8_emptyOrMissingItems...`; http `R8_...Is400WithApiError` | PASS |
| R9 | service `R9_blankOrMissingUser...`; http `R9_...Is400WithApiError` | PASS |
| R10 | service `R10_samePartListedTwice...`; http `R10_duplicatePartInOneRequestIs400...` | PASS |
| R11 | service `R11_unknownPart...`; http `R11_unknownPartIs404...` | PASS |
| R12 | service `R12_unknownJobIsNotFound`; http `R12_unknownJobIs404WithApiError` | PASS |
| R13 | service `R13_cancelledOrCompletedJob...`; http `R13_cancelledOrCompletedJobIs409...` | PASS |
| R14 | service `R14_duplicateActiveReservation...` (+ confirmed variant); http `R14_duplicateActiveReservationIs409...` | PASS |
| R15 | service `R15_sameRequestIdAndSameContent...`; http `R15_...` | PASS |
| R16 | service `R16_...`; http `R16_...Is409WithApiError` | PASS |
| R17 | service `R17_requestIdIsCheckedFirst...`; http `R17_...` | PASS |
| R18 | service `R18_failedRequestsAreNotRemembered...`; http `R18_...` | PASS |
| R19 | http `R19_tenConcurrentReservations...` (10 threads, 3x 201, 7x 409, available 0) | PASS |
| R20 | service `R20_...`; http `R20_confirmReturns200Confirmed` | PASS |
| R21 | service `R21_criticRejection...` (stub) and `R21_defaultCritic...`; http `R21_...` (stub, real critic) | PASS |
| R22 | service `R22_criticThrowing...` (stub); http `R22_criticErrorReturns503...` | PASS |
| R23 | service `R23_confirmOnConfirmedRejectedOrReleased...`; http `R23_confirmOnNonHeldIs409...` | PASS |
| R24 | service `R24_...`; http `R24_...` | PASS |
| R25 | service `R25_releasingTwice...`; http `R25_releaseTwice...` | PASS |
| R26 | service `R26_notes...` (3 tests); http `R26_notesAreStored...` | PASS |
| R27 | service `R27_...`; http `R27_...` | PASS |
| R28 | service `R28_featureOneModelAndBufferAreUnchanged`; http `R28_postApiJobs...`; existing Feature 1 tests unchanged | PASS |
| R29 | `assertApiError` on every 400/404/409/503 in http tests; `R29_malformedJsonIs400WithApiError` | PASS |
| R30 | **STALE, re-check needed (C2 review).** The note below was written for an earlier build; that screen had no Confirm button, so it cannot describe this code. A Confirm button was added on 2026-12-03 (decisions D18) and `ng build` compiles, but the four manual steps must be repeated by the human and the date recorded here. Earlier note: Angular screen: no frontend test runner (no karma/jasmine in `frontend/package.json`), so checked by hand by the human on 2026-12-02 against the running backend: reserve Filter 16in x 2 for job 1 (HELD, available 5 -> 3), Confirm (CONFIRMED), Release (RELEASED, available back to 5), and Thermostat (stock 0) shows the "Part unavailable" error. All four steps passed. (Two UI defects found and fixed on the way: unstyled `select` in the component CSS, and a stale backend process without the new endpoints.) | VERIFIED (manual) |
| R31 | service `R31_...`; http `R31_getPartsIncludesUniqueSku...` | PASS |
| R32 | service `R32_...`; http `R32_...` | PASS |
| R33 | service `R33_...`; http `R33_...` (exact message) | PASS |
| R34 | service `R34_...`; http `R34_...` | PASS |
| R35 | service `R35_...` (2 tests); http `R35_...` | PASS |
