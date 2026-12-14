# LLD: `com.serviceforge.service`

Mode: Rewrite with compliance review (rule-forced; the real work is an in-place upgrade, framework gap 2, risk R-21). Container: `Backend API`. Tasks: T-01 (HUMAN), T-11, T-12, T-16, T-17, T-34. Features: F-1, F-2, F-3, F-4, F-5, F-6, F-7, F-8, F-9, F-10. Hardest backend module (coupling 5, complexity 5, 75 branches); strictest parity proof (ADR-014). Class and package names are kept so the 127 baseline tests port unchanged (ADR-002).

## Responsibilities

- `TechnicianAvailabilityService`: list technicians and jobs, book a job under the 45-minute two-sided buffer, answer availability (AC-1.9, AC-2.3, AC-2.7, AC-2.9, AC-3.8). `backend/src/main/java/com/serviceforge/service/TechnicianAvailabilityService.java:30-107`.
- `JobBoardService`: all jobs as board rows, sorted by start then id, optional date and status filter, "Unknown technician" fallback (AC-4.1, AC-4.8). `JobBoardService.java:23-38`.
- `PartService`: stock, low stock, sku-route hold, job-route multi-part hold with idempotency, confirm, delete-release, status-release, reservation list (F-5 to F-10). `PartService.java:35-347`.
- `DefaultReservationCritic` implementing `ReservationCritic`: plain rule check, never reads notes (AC-8.7). `DefaultReservationCritic.java:24-40`.
- Exceptions `InvalidBookingException` (400), `CriticUnavailableException` (503), and `CriticVerdict` record. Plain `IllegalArgumentException` means 404 and `IllegalStateException` means 409 in the controllers (`ReservationController.java:47-69`).

## API surface

| Class | Signature | Rule and error |
|---|---|---|
| `TechnicianAvailabilityService` | `public static final int TRAVEL_BUFFER_MINUTES = 45` | NFR-01, equality |
| | `List<Technician> getAllTechnicians()`, `Optional<Technician> findTechnician(Long)`, `List<Job> getJobsForTechnician(Long)` | unfiltered by status (AC-1.9) |
| | `Job bookJob(Long technicianId, String customerName, LocalDateTime start, LocalDateTime end)` | order: end after start else `InvalidBookingException("End time {end} must be after start time {start}")`; technician else `IllegalArgumentException("No technician with id {id}")`; first non-CANCELLED overlap else `IllegalStateException("Technician {name} already has a job from {s} to {e} that conflicts with {ns} to {ne} (including a 45-minute travel buffer)")`; save as `SCHEDULED` with `nextJobId()` |
| | `boolean isAvailable(Long, LocalDateTime, LocalDateTime)` | same checks without saving (AC-3.8) |
| | `private boolean overlapsWithBuffer(Job, LocalDateTime, LocalDateTime)` | `newStart.isBefore(existing.end + 45m) && existing.start.isBefore(newEnd + 45m)`; exactly 45 minutes is allowed |
| `JobBoardService` | `List<JobBoardRow> listJobs(LocalDate date, JobStatus status)` | filter by `startTime.toLocalDate()` and status, sort by `startTime` then `id`, `technicianName` or "Unknown technician" |
| `PartService` | `List<Map<String,Object>> listParts()`, `getPart(String sku)`, `listLowStock(int threshold)` | rows built by `row(Part)`: `id, sku, name, quantityOnHand, stock, available`; low stock filters `available <= threshold`, sorts by available then id; negative threshold `InvalidBookingException("threshold must be a whole number of 0 or more")` (`PartService.java:60-90`) |
| | `PartReservation reserve(String sku, Long jobId, Integer quantity, boolean enforceOneActivePerJobPart)` and the three-argument overload | order: jobId null `"jobId is required"`; quantity null or below 1 `"quantity must be at least 1"`; then under the lock sku (404 "unknown sku '{sku}'; known skus are ..."), job (404 "No job with id {id}"), job status (409 "Job {id} is {status}; only SCHEDULED jobs can reserve parts"), active hold when enforced (409 "Job {id} already has an active reservation for {sku}"), stock (409 "insufficient stock for {sku}: requested {q}, available {n}"); stores user "api" and a `UUID` requestId. The three-argument overload is test seam T1 and is kept (`PartService.java:93-129`) |
| | `ReservationResult reserveForJob(Long jobId, ReserveRequest req)` | `validate(req)` first (400 messages in `PartService.java:277-312`), then under the lock: replay by `requestId` (same fingerprint returns the remembered result; different fingerprint 409 "requestId '{id}' was already used for a different request"), job 404, parts 404, job status 409, active hold per part 409 naming the part name, then per part `available <= 0` 409 "Part unavailable: {name} has no available stock (requested {n})" and `requested > available` 409 "insufficient stock for {name}: requested {n}, available {m}"; then one row per item, `user.trim()`, `notes` as given, remembered after the write |
| | `PartReservation confirm(Long id)` | not found 404 "No reservation with id {id}"; not HELD 409 "Reservation {id} is {status}; only HELD reservations can be confirmed"; critic exception to `CriticUnavailableException("Reservation critic unavailable; reservation {id} stays HELD, retry or release it")`; approve gives `CONFIRMED`; reject gives `REJECTED` and `decisionReason` "Rejected by reservation critic: {reason}" |
| | `PartReservation release(Long id)` | removes the row whatever its status; unknown 404 (AC-9.4) |
| | `PartReservation releaseHold(Long id)` | active becomes `RELEASED`; other statuses returned unchanged (AC-9.4) |
| | `List<PartReservation> listReservations(String sku, Long jobId)` | unknown sku 404 first; active only, creation order (AC-10.6) |
| | `PartService(MockDataStore)` and `PartService(MockDataStore, ReservationCritic)` | the one-argument constructor is test seam T3 and is kept; the two-argument one is the injection constructor |
| `DefaultReservationCritic` | `CriticVerdict review(PartReservation r, int availableForPart)` | reject if not HELD, job missing or not SCHEDULED, quantity below 1, available below 0; else approve; no reference to `notes` (pinned by `xcheck_correctness_criticSourceNeverReadsNotes`, #107) |

The error messages above are copied from the cited lines and are the contract; a message change fails the parity harness.

## Data ownership

- Owns the reservation list, `nextReservationId`, and the remembered-request map `Map<String, RememberedRequest(fingerprint, result)>` inside `PartService` (`PartService.java:39-45`), all guarded by one `private final Object lock` (ADR-006, NFR-25, NFR-28). The map is never cleared by delete or status release and never expired (ADR-013, AC-7.5, NFR-16).
- Reads, never owns, jobs, parts and technicians from `MockDataStore`.
- `availableOf(Part)` recomputes on every call by scanning all reservations: active status, same sku, job exists and is not `CANCELLED`; `quantityOnHand` minus the sum (NFR-27, AC-5.8; `PartService.java:326-335`). No cache is added.
- PII held here: reservation `user` (PII-03) and `notes` (PII-04), in memory only; both stay out of every log line (ADR-017).

## Internals

- Concurrency: every ledger read and write is `synchronized (lock)` on one monitor; no virtual threads, no `@Async`, no per-part lock (ADR-006). Java 21 is not a reason to change this; a monitor can pin a carrier thread under virtual threads, so any later move is a new ADR (R-13). Pinned by `r19_...` (#19, 20 rounds), `ecB_...` (#38), `ecH_...` (#56), `t10_*` (#91, #99, 50 rounds).
- Booking is not guarded (ADR-007, AC-2.10): `bookJob` checks `getJobsForTechnician` then calls `save` with no lock. **This is replicated only if the person records "replicate" in T-01.** If the person records a fix, a superseding ADR defines the lock and the outcome scenarios BJ-IF-FIX in `book-job.md` apply; this LLD does not choose. T-12 records the legacy's concurrent behaviour first as a characterisation test outside the baseline.
- Order of checks is part of the contract (AC-6.9, AC-7.8); the replay check precedes job lookup so a replay of an old request returns before the job-status test (`r17_requestIdIsCheckedBeforeJobStatus`, #45).
- Validation limits: `requestId` and `user` at most 100 characters (`MAX_ID_TEXT_LENGTH`), `notes` at most 500, `items` not empty, each item has `partId` and `quantity >= 1`, no repeated part (NFR-07 to NFR-09).
- Logging (ADR-017, T-34): SLF4J at start-up and for unexpected exceptions only; no message may include `customerName`, technician name, `user`, `notes`. The 409 conflict text keeps the name because AC-2.7 pins it, but the logger must not receive that text.
- Dead members: none in this module are on the exclusion list. Test seams kept: `reserve/3` (T1), the one-argument constructor (T3) (A-10, T-11).
- Source-text guard tests #107 and #108 read production source text (`xcheck_correctness_reservationSourcesNeverReferenceTheFeatureOneBuffer`); the target source must keep the property they assert (no `45`, `BUFFER`, `TRAVEL` in `PartService`, `ReservationController`, `DefaultReservationCritic`), including in any new log or comment text.

## Integration

- Callers: the four controllers (`com-serviceforge-controller.md`). Dependencies: `MockDataStore`, DTOs and model.
- Parity: the 127 baseline tests (T-19) plus the harness replay of every error message above (T-20).
- Scenarios: `book-job.md`, `technician-availability-check.md`, `job-board.md`, `parts-stock-low-stock.md`, `reserve-part.md`, `reserve-parts-for-job.md`, `confirm-reservation.md`, `release-reservation.md`, `list-reservations.md`.
