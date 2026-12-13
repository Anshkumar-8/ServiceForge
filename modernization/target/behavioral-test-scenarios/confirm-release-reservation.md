# Capability: confirm and release reservation (features F2, F3)
Stories S-06, S-07. ACs: F2-R20…R25, `pipeline/features/feature-3-release-reservation.md` T1–T14 (`F3-T<n>`). Confirm uses a backend rule check (the critic), not AI. Holds have no expiry (A-6). Release has no authorization (R-01). Classification: parity.

## Scenarios
| Id | Given / When / Then | ACs covered | Parity anchor |
|---|---|---|---|
| CR-01 | Given a HELD reservation and a passing critic, when confirm runs, then 200 and status CONFIRMED. | F2-R20 | map at T-01 |
| CR-02 | Given a HELD reservation whose job is CANCELLED, when confirm runs, then the critic rejects: status REJECTED, stock freed, response says so. | F2-R21 | map at T-01 |
| CR-03 | Given a HELD reservation and a failing critic, when confirm runs, then 503, status stays HELD and stock stays reserved. | F2-R22 | map at T-01 |
| CR-04 | Given a CONFIRMED, REJECTED or RELEASED reservation, when confirm runs, then 409 and nothing changes. | F2-R23 | map at T-01 |
| CR-05 | Given a HELD or CONFIRMED reservation, when `POST /api/reservations/{id}/release` runs, then 200, status RELEASED, stock restored. | F2-R24 | map at T-01 |
| CR-06 | Given a RELEASED reservation, when release runs again, then 200 with no change and stock restored once. | F2-R25 | map at T-01 |
| CR-07 | Given job 1 holds `FLT-16` x 2 (id N), when `DELETE /api/reservations/N`, then 200 with id, sku, jobId, quantity, and `FLT-16` available returns to 5 with no restart. | F3-T1 | map at T-01 |
| CR-08 | Given no reservation 99999, when `DELETE /api/reservations/99999`, then 404 `ApiError` naming the id and no stock change. | F3-T2 | map at T-01 |
| CR-09 | Given a reservation was already deleted, when `DELETE` is sent again, then 404 and stock restored exactly once. | F3-T3 | `ecH_twoConcurrentReleasesOfOneReservationRestoreStockOnce` (related) |
| CR-10 | Given `DELETE /api/reservations/abc`, then 400 `ApiError` and nothing changes. | F3-T4 | map at T-01 |
| CR-11 | Given `CMP-CLUTCH` fully held by job 1, when that hold is released, then job 2 can reserve it (201). | F3-T5 | map at T-01 |
| CR-12 | Given two reservations on one sku, when one is released, then only its quantity returns. | F3-T6 | map at T-01 |
| CR-13 | Given a reservation on a CANCELLED job, when released, then 200, available is unchanged by the release and the row leaves the list. | F3-T7 | map at T-01 |
| CR-14 | Given no reservations, when `GET /api/reservations`, then 200 `[]`; after two reserves both appear (id, sku, jobId, quantity) in creation order. | F3-T8 | map at T-01 |
| CR-15 | Given reservations across skus and jobs, when filtered by `?sku=` or `?jobId=`, then only matches return; an unknown sku gives 404 naming the known skus; no matches gives 200 `[]`. | F3-T9 | map at T-01 |
| CR-16 | Given 10 threads releasing distinct reservations while 10 others reserve, then `available` is never negative or above on-hand and each released id succeeds once. | F3-T10 | `ReleaseReservationTest` race test |
| CR-17 | Given the existing reserve behaviour, then sku-route statuses, bodies and messages are unchanged and `quantityOnHand` is never altered by reserve or release. | F3-T11 | map at T-01 |
| CR-18 | Given the parts screen, when the user reserves `FLT-16` x 2, clicks Release and confirms, then the row disappears and availability goes 3 → 5 with no reload; releasing an already-removed row shows the 404 message. | F3-T14 | none (manual check in legacy; no spec) |
