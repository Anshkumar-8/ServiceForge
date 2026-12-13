# LLD: backend model and DTOs

Modules: `backend/.../model`, `backend/.../dto`. Routing mode: Rewrite with compliance review. Task T-03.

## Legacy inventory (class names from the repo inventory; field lists to be extracted at T-03)
- Model: `Job`, `JobStatus` (SCHEDULED, COMPLETED, CANCELLED), `Part`, `PartReservation`, `ReservationStatus` (HELD, CONFIRMED, REJECTED, RELEASED), `Technician`.
- DTO: `ApiError`, `BookJobRequest`, `JobBoardRow`, `ReservationResult`, `ReserveItemRequest`, `ReserveRequest`.
- `PartReservation.status` and `decisionReason` are `volatile` in legacy; job status is a plain field.

## Rules
- Field names, JSON names and enum values do not change (ADR-013).
- `Job` carries `customerName`; `JobBoardRow` carries customer and technician names; `ReservationResult` carries `user`. These are PII-01…03 and drive the compliance review.
- Request limits to keep: `requestId` and `user` ≤ 100 characters, `notes` ≤ 500, `items[]` of `{partId, quantity ≥ 1}`, no duplicate `partId`.
- Records or immutable types are allowed for DTOs if the JSON is byte-identical (checked by the harness).
- The `volatile` fields become lock-guarded state (ADR-003).

## Open
NEEDS-EVIDENCE: the complete field list and types. This LLD does not invent them; T-03 extracts them from source.

## Tests
Covered through the endpoint scenarios; no separate scenario file.
