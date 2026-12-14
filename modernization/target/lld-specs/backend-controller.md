# LLD: backend controllers and error advice

Module: `backend/.../controller` (routing mode: Rewrite with compliance review). Tasks T-09, T-10. ADR-008, ADR-013.

## Contract (frozen; from the inventory of `DispatchController`, `JobController`, `ReservationController`, `TechnicianController`)

| Method and path | Success | Errors |
|---|---|---|
| `GET /api/technicians` | 200 list | |
| `GET /api/technicians/{id}` | 200 | 404 |
| `GET /api/technicians/{id}/jobs` | 200 | 404 |
| `GET /api/technicians/{id}/availability?start&end` | 200 `{technicianId,start,end,available,travelBufferMinutes}` | 400, 404 |
| `POST /api/jobs` | 201 `Job` | 400, 404, 409 |
| `GET /api/jobs?date&status` | 200 `JobBoardRow[]` (sorted by start, then id) | 400 |
| `GET /api/parts` | 200 | |
| `GET /api/parts/low-stock?threshold` | 200 (sorted by available, then id) | 400 |
| `GET /api/parts/{sku}` | 200 | 404 |
| `POST /api/parts/{sku}/reservations` | 201 | 400, 404, 409 |
| `POST /api/jobs/{jobId}/reservations` | 201 `ReservationResult` | 400, 404, 409 |
| `GET /api/reservations?sku&jobId` | 200 (active only) | 404 |
| `DELETE /api/reservations/{id}` | 200 (removes the row) | 400, 404 |
| `POST /api/reservations/{id}/confirm` | 200 | 404, 409, 503 |
| `POST /api/reservations/{id}/release` | 200 (status RELEASED) | 404 |

## Design

- One `@RestControllerAdvice` (`ApiErrorAdvice`) replaces the handlers in `DispatchController` and `ReservationController`.
- Mapping: `InvalidBookingException` and unreadable JSON → 400; `IllegalArgumentException` → 404; `IllegalStateException` → 409; `CriticUnavailableException` → 503. Body `ApiError{message}`.
- Controllers keep `ResponseEntity<T>` and constructor injection.
- `POST /api/parts/{sku}/reservations` keeps its raw-map body shape (frozen).
- `@Valid` failures on `POST /api/jobs` keep the legacy body until C-1 (A-5).

## Tests
`error-contract.md`, `reserve-part.md`, `confirm-release-reservation.md`, `low-stock.md`, `job-board.md`, `technician-availability.md`.
