# Scenarios: error contract and framework-produced bodies (cross-cutting)

Capability: every error answers an `ApiError` with one `message` (NFR-29), and the four answers the framework produces are captured from the legacy first and pinned in the target (ADR-015). Modules: `com.serviceforge.controller`, `com.serviceforge.dto`, `com.serviceforge.service`. Tasks: T-09, T-18, T-20. Anchor key as in `technician-roster.md`.

The four captures are NEEDS-EVIDENCE today: the legacy was never built and run for these cases (A-11). Each scenario below has two parts: the capture step on the legacy tag (T-09) and the assertion on the target (T-18, T-20). **The expected status and body are not written here and are not guessed.** If the target cannot match a capture, the diff goes to a person (C-2) and the framework default is not accepted silently.

## Scenarios

| Id | Given | When | Then | ACs covered | Parity anchor |
|---|---|---|---|---|---|
| EC-01 | the legacy built from tag `legacy-frozen-v1` and the target | `GET /api/technicians/abc` and `GET /api/technicians/abc/jobs` | the target status, headers that matter and body equal the recorded legacy answer; NEEDS-EVIDENCE for the value until T-09 | AC-1.3 | GAP AC-1.3; T-09 capture; ADR-015 |
| EC-02 | the same two builds | `POST /api/jobs` with `technicianId` missing; with `startTime` missing; with `endTime` missing; with `customerName` blank and with it absent | each answer equals the recorded legacy answer (status and body); the frontend reads `err.error.message`, so whether a `message` exists in this body is a recorded fact, not an assumption | AC-2.2 | GAP AC-2.2; T-09; ADR-015 |
| EC-03 | the same two builds | `GET /api/technicians/1/availability` with `start` missing, with `end` missing, with both missing | each answer equals the recorded legacy answer | AC-3.3 | GAP AC-3.3; T-09 |
| EC-04 | the same two builds | `GET /api/reservations?jobId=abc` | the answer equals the recorded legacy answer | AC-10.2 | #97 `t9_filters` covers the unknown-sku part only; T-09 captures this part |
| EC-05 | the 15 routes | one request per documented error status: 400, 404, 409 and 503 | every body is an `ApiError` with a `message`; 400 invalid input, 404 unknown id, 409 conflict, 503 critic unavailable | AC-7.2, AC-7.3, AC-7.6, AC-8.5 | #28 `r29_everyErrorStatusCarriesAnApiErrorBody` (ported unchanged) |
| EC-06 | EC-01 to EC-04 recorded; the target uses a newer Spring Boot 3.x | the harness diffs the target against the capture | a zero-diff result closes the NEEDS-EVIDENCE rows of the E1 register; a diff stops release and is shown to a person; the harness reports it and does not whitelist it | AC-1.3, AC-2.2, AC-3.3, AC-10.2 | T-20; C-2 |
