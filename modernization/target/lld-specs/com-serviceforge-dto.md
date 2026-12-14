# LLD: `com.serviceforge.dto`

Mode: Rewrite with compliance review. Container: `Backend API`. Tasks: T-14. Features: F-2, F-4, F-6, F-7. Fan-in 78; converts with the model, before dependents.

## Responsibilities

- Request and response shapes for the HTTP layer: `ApiError`, `BookJobRequest`, `JobBoardRow`, `ReserveRequest`, `ReserveItemRequest`, `ReservationResult` (`backend/src/main/java/com/serviceforge/dto/`). Confirmed fact (file list).
- Hold the bean-validation annotations of `BookJobRequest` (AC-2.2) and the one-field error body `ApiError` (NFR-29).

## API surface

| DTO | Fields and rules |
|---|---|
| `ApiError` | `ApiError(String message)`, `getMessage()`. The only error body for every handler written in the subject (`ApiError.java:3-14`). One field `message` |
| `BookJobRequest` | `technicianId` `@NotNull Long`; `customerName` `@NotBlank String`; `startTime` `@NotNull LocalDateTime`; `endTime` `@NotNull LocalDateTime` (AC-2.1, AC-2.2; `BookJobRequest.java:10-20`). Used with `@Valid @RequestBody` in `JobController`. The 400 body when this fails is framework-produced and is captured first by T-09 (ADR-015, NEEDS-EVIDENCE until then) |
| `JobBoardRow` | `id`, `customerName`, `technicianName`, `startTime`, `endTime`, `status`; no `technicianId` (AC-4.1; `JobBoardRow.java:8-13`). ADR-011 does not add one |
| `ReserveRequest` | `requestId`, `user`, `notes`, `items` (`List<ReserveItemRequest>`) (AC-7.1; `ReserveRequest.java:8-11`) |
| `ReserveItemRequest` | `partId` (Long), `quantity` (Integer) (`ReserveItemRequest.java:5-6`) |
| `ReservationResult` | `requestId`, `jobId`, `user`, `notes`, `createdAt` (String), `status`, `reservations` (`List<PartReservation>`) (AC-7.1; `ReservationResult.java:10-15`) |

Getter and setter names are kept so the Jackson field names match the legacy exactly.

## Data ownership

Owns no data. `BookJobRequest.customerName`, `JobBoardRow.customerName` and `ReserveRequest.user` and `notes` carry PII-01, PII-03 and PII-04 in transit (`modernization/scan/compliance-map.md`). They are copied into model objects and never logged (ADR-017).

## Internals

- Validation owned here: only the four `BookJobRequest` annotations (AC-2.2). All limits (100 characters for `requestId` and `user`, 500 for `notes`, quantity at least 1) are enforced in `PartService`, not by annotation, so the exact message strings stay in one place (NFR-07, NFR-08, NFR-09; `PartService.java:274-312`). The target does not move them onto annotations because that would change the message text and the order of checks (AC-7.8).
- Error contract: `ApiError` is the single shape; a new error body type must not be introduced (NFR-29).
- Concurrency: DTOs are immutable per request and shared by no thread.
- Jakarta validation: the starter `spring-boot-starter-validation` stays, with `jakarta.validation` imports as in the legacy (Boot 3.x already uses the `jakarta` namespace).

## Integration

- Used by `com.serviceforge.controller` (bind and return), `com.serviceforge.service` (`PartService`, `JobBoardService`).
- Contract with `frontend-src-app-models.md` and `mcp-server-src.md`: the JSON field names above.
- Parity: harness bodies for `GET /api/jobs`, `POST /api/jobs`, `POST /api/jobs/{jobId}/reservations` are diffed field by field (`parity/run.mjs`).
