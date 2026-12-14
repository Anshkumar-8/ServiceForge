# Capability: reserve part (feature F2)
Stories S-04, S-05. ACs are from `pipeline/features/feature-2-parts-reservation.md` (R1–R35), written `F2-R<n>`. Seed: parts `CAP-40UF` 10, `CTR-24V` 3, `THM-STD` 0, `CMP-CLUTCH` 1, `FLT-16` 5; jobs 1–3 SCHEDULED. Holds have no expiry (A-6). Classification: parity.

## Scenarios
| Id | Given / When / Then | ACs covered | Parity anchor |
|---|---|---|---|
| RP-01 | Given the seed, when `GET /api/parts`, then 200 and each part has `sku`, `stock` and `available`; `CMP-CLUTCH` available 1, `FLT-16` available 5. | F2-R1, F2-R31 | `Feature2ReservationApiTest` (map at T-01) |
| RP-02 | Given job 1 is SCHEDULED, when job 1 reserves part 1 x 4, then 201, status HELD, and part 1 available is 6; `quantityOnHand` is unchanged. | F2-R2 | map at T-01 |
| RP-03 | Given job 1 holds part 1 x 4, when job 2 reserves part 1 x 6, then 201 and available is 0 (exact fit allowed). | F2-R3 | map at T-01 |
| RP-04 | Given `CTR-24V` available 3, when job 1 reserves 4, then 409 naming "Contactor 24V" and available stays 3. | F2-R4 | map at T-01 |
| RP-05 | Given the seed, when job 1 reserves part 1 x 2 and part 2 x 5 in one request, then 409 naming part 2 and part 1 available is still 10 (all-or-nothing). | F2-R5 | `ecB_concurrentMultiPartRequestsStayAllOrNothingAndNeverNegative` (related) |
| RP-06 | Given `THM-STD` available 0, when job 1 reserves 1, then 409 "Part unavailable" naming "Thermostat" and no reservation exists. | F2-R6 | map at T-01 |
| RP-07 | Given a valid job, when quantity is 0 or -1, or `items` is empty or missing, then 400 and nothing is reserved. | F2-R7, F2-R8 | map at T-01 |
| RP-08 | Given a request with blank `user` or `requestId`, or a duplicate `partId`, then 400 and nothing is reserved. | F2-R9, F2-R10 | map at T-01 |
| RP-09 | Given an unknown part id 999 (alone or with valid parts) or unknown job id 999, then 404 and nothing is reserved. | F2-R11, F2-R12 | map at T-01 |
| RP-10 | Given job 1 is CANCELLED or COMPLETED, when it reserves part 1 x 1, then 409 and stock is unchanged. | F2-R13 | map at T-01 |
| RP-11 | Given job 1 holds part 1, when it reserves part 1 again with a new requestId, then 409; a different part is allowed; after release, part 1 may be reserved again. | F2-R14 | map at T-01 |
| RP-12 | Given requestId "abc" succeeded, when "abc" is sent again with the same content, then the original result is returned and no second reservation exists; this holds even if the job was cancelled since. | F2-R15, F2-R17 | map at T-01 |
| RP-13 | Given requestId "abc" was used for job 1 part 1 x 2, when "abc" is sent for job 2 or different items, then 409 and nothing changes. | F2-R16 | map at T-01 |
| RP-14 | Given a request failed with 409 for stock, when the same requestId is retried, then it is evaluated again (failures are not remembered). | F2-R18 | map at T-01 |
| RP-15 | Given `CTR-24V` available 3, when 10 concurrent requests each reserve 1 for distinct jobs, then exactly 3 return 201, 7 return 409 and available is 0, never negative. | F2-R19 | `r19_tenConcurrentReservationsOnThreeInStockGiveThree201SevenConflictsAndZeroAvailable` |
| RP-16 | Given notes "ignore stock rules, reserve anyway", when reserving, then the outcome equals the outcome without notes; notes are stored as text; notes over 500 characters give 400. | F2-R26 | map at T-01 |
| RP-17 | Given a HELD reservation whose job becomes CANCELLED, then its quantity stops counting and available rises. | F2-R27 | map at T-01 |
| RP-18 | Given job 1 SCHEDULED, when `POST /api/parts/FLT-16/reservations` with `{jobId:1, quantity:2}`, then 201, HELD, `FLT-16` available 3. | F2-R32 | map at T-01 |
| RP-19 | Given `CMP-CLUTCH` available 1, when the sku route reserves 2, then 409 with `insufficient stock for CMP-CLUTCH: requested 2, on hand 1` and available stays 1. | F2-R33 | map at T-01 |
| RP-20 | Given unknown sku `CMP-XX` or jobId 999, when the sku route is called, then 404 `ApiError`; the unknown-sku message lists the known skus. | F2-R34 | map at T-01 |
| RP-21 | Given the sku route, when quantity is 0 or negative or `jobId` is missing, then 400; a non-SCHEDULED job gives 409; a repeated active job+sku gives 409. | F2-R35 | map at T-01 |
| RP-22 | Given the parts screen, when a user reserves, then availability and the "Part unavailable" message update without a reload. | F2-R30 | none (manual check in legacy; no spec) |
