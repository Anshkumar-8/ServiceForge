# Capability: low-stock list (feature F4)
Story S-08. ACs: `pipeline/features/feature-4-low-stock-list.md` L1–L14 (`F4-L<n>`). `available` is compared, not on-hand. Sort is `available` ascending, then `id` ascending. Classification: parity.

## Scenarios
| Id | Given / When / Then | ACs covered | Parity anchor |
|---|---|---|---|
| LS-01 | Given the seed, when `GET /api/parts/low-stock?threshold=3`, then 200 and `THM-STD` (0), `CMP-CLUTCH` (1), `CTR-24V` (3), in that order, each with `id, sku, name, quantityOnHand, stock, available`. | F4-L1 | `Feature4LowStockApiTest` (map at T-01) |
| LS-02 | Given the seed, when `threshold=3` then `CTR-24V` is included (inclusive boundary); with `threshold=2` it is absent. | F4-L2 | map at T-01 |
| LS-03 | Given job 1 holds `CAP-40UF` x 9, when `threshold=1` then `CAP-40UF` is returned (on-hand 10, available 1); with `threshold=0` it is not. | F4-L3 | map at T-01 |
| LS-04 | Given the seed, when `threshold=0`, then only `THM-STD`. | F4-L4 | map at T-01 |
| LS-05 | Given the seed, when `threshold=1000`, then all five parts in order `THM-STD`, `CMP-CLUTCH`, `CTR-24V`, `FLT-16`, `CAP-40UF`. | F4-L5 | map at T-01 |
| LS-06 | Given `FLT-16` held x 4 (available 1, tie with `CMP-CLUTCH`), when `threshold=1`, then `THM-STD`, `CMP-CLUTCH` (id 4), `FLT-16` (id 5). | F4-L6 | map at T-01 |
| LS-07 | Given `FLT-16` is listed for `threshold=1`, when its reservation is released, then the next query no longer lists it, with no restart. | F4-L7 | map at T-01 |
| LS-08 | Given `FLT-16` is listed and its job becomes CANCELLED, then the next query no longer lists it. | F4-L8 | map at T-01 |
| LS-09 | Given RELEASED or REJECTED rows, then they do not reduce `available`; HELD or CONFIRMED rows of a non-cancelled job do. | F4-L9 | map at T-01 |
| LS-10 | Given `threshold` missing, `abc`, `1.5`, empty, `-1` or `99999999999`, then 400 `ApiError` naming `threshold`; never Spring's default body or a 500. | F4-L10 | map at T-01 |
| LS-11 | Given `+3`, `00` and `-0`, then `+3` and `-0` return 400 and `00` is accepted as 0 (the legacy parser choice, per the feature's resolved OQ4). | F4-L11 | map at T-01 |
| LS-12 | Given every part's available exceeds N, when `threshold=N`, then 200 `[]`, not 404. | F4-L12 | map at T-01 |
| LS-13 | Given repeated calls, then `GET /api/parts` and `GET /api/reservations` are unchanged; `POST`, `PUT`, `DELETE` on the path return 405 or 404 and change nothing. | F4-L13 | map at T-01 |
| LS-14 | Given the earlier features, then their endpoints and test suites pass unchanged. | F4-L14 | whole legacy suite |
