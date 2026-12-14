# LLD: `com.serviceforge.model`

Mode: Rewrite with compliance review (routing table; behavioural-complexity override 4 to 2 recorded there). Container: `Backend API`. Tasks: T-11, T-14. Features: F-1, F-2, F-5, F-6, F-8, F-9, F-10, F-14. Highest fan-in (102), so it is the first backend module converted.

## Responsibilities

- Define the six domain types that are serialised to JSON: `Job`, `JobStatus`, `Technician`, `Part`, `PartReservation`, `ReservationStatus` (`backend/src/main/java/com/serviceforge/model/`). Confirmed fact (file list).
- Carry the only rule-bearing members: `ReservationStatus.isActive()` is true for `HELD` and `CONFIRMED` only (AC-10.6; `backend/src/main/java/com/serviceforge/model/ReservationStatus.java:8-10`) and the three `JobStatus` values `SCHEDULED`, `COMPLETED`, `CANCELLED` (AC-1.2; `backend/src/main/java/com/serviceforge/model/JobStatus.java:3-7`).
- Port as unchanged class names so the baseline tests that name them port unchanged (ADR-002).

## API surface

JSON shapes are the contract. Serialisation is Jackson as in the legacy; no annotation is added or removed except where stated.

| Type | Fields (JSON order as serialised today) | Notes |
|---|---|---|
| `Technician` | `id` (Long), `name`, `region` | three seeded (AC-1.1; `Technician.java:5-7`). Setters `setName/1`, `setRegion/1` are X2 and X3 and are not carried (after T-11) |
| `Job` | `id`, `technicianId`, `customerName`, `startTime`, `endTime` (`LocalDateTime`), `status` (`JobStatus`) | AC-1.2 (`Job.java:7-12`). `setStatus(JobStatus)` is test seam T2 and is kept because baseline tests call it (`Job.java:48-50`; C-8) |
| `Part` | `id`, `sku`, `name`, `quantityOnHand` (final) | `quantityOnHand` is never decremented (AC-5.6; `Part.java:8`). The three-argument constructor is X4 and is not carried; the four-argument constructor stays |
| `PartReservation` | `id`, `sku`, `jobId`, `quantity`, `partId`, `user`, `notes`, `requestId`, `createdAt`, `status`, `decisionReason` | `@JsonInclude(NON_NULL)` stays so `notes` and `decisionReason` are omitted when null (AC-6.1; `PartReservation.java:11`). The four-argument constructor is X5 and is not carried; the eight-argument constructor stays |
| `JobStatus`, `ReservationStatus` | enums | `ReservationStatus` values `HELD`, `CONFIRMED`, `REJECTED`, `RELEASED`; `isActive()` as above |

## Data ownership

Owns no store. Instances live in `MockDataStore` (technicians, jobs, parts) and in the `PartService` ledger (reservations); see `com-serviceforge-data.md` and `com-serviceforge-service.md`. The PII-bearing fields are `Job.customerName` (PII-01), `Technician.name` (PII-02), `PartReservation.user` (PII-03), `PartReservation.notes` (PII-04) (`modernization/scan/compliance-map.md`, PII fields). They are never logged (ADR-017).

## Internals

- Validation: none in the model. Error contract: none. Concurrency: the model is mutable only through `PartReservation` status and decision fields, which are written inside the `PartService` lock; `Job.status` is written by the test seam only. No synchronisation is added in the model (ADR-006, ADR-007).
- T-11 step before deletion: a search over `backend/src/test` for `setName(`, `setRegion(`, the three-argument `Part(` and the four-argument `PartReservation(` must return no baseline caller; if one is found the member is kept and the exclusion is reported (A-10, T-AC-5).
- JSON parity: a serialisation test per type asserts the field set and the omission of null `notes` and `decisionReason`. The baseline anchor is `r28_featureOneModelsStatusBufferAndBookingResponseAreUnchanged` (#9) which must pass unchanged (T-14, `regression-baseline.md`).
- Java 21 may use `record` for new types only; the legacy classes are not converted to records because Jackson output and test constructors must stay identical. Target intention.

## Integration

- Used by every other backend module (`complexity-routing-table.md`: fan-in 102). Converted before `data`, `service` and `controller` (conversion order step 1).
- The `Web Frontend` type files in `frontend-src-app-models.md` mirror these shapes by hand; the parity harness diffs the JSON, not the types.
- The MCP server reads these shapes only through the HTTP responses, after `sanitize.ts`.
