# LLD: `com.serviceforge.data`

Mode: Rewrite with compliance review. Container: `Backend API`, owned data `In-Memory Store` (`target-architecture.md` 4.5). Tasks: T-11, T-15. Features: F-1, F-14 (and read by F-2, F-4, F-5 to F-10). Shared kernel, fan-in 26: converts before the services.

## Responsibilities

- Hold technicians, jobs and parts in plain lists, seeded at start, lost at restart (NFR-24, ADR-005; `backend/src/main/java/com/serviceforge/data/MockDataStore.java:19-21`). Confirmed fact.
- Seed exactly: three technicians Jordan Reyes (North), Priya Nair (South), Sam Okafor (East); three `SCHEDULED` jobs dated today (Acme Corp technician 1 09:00-11:00, Northwind Traders technician 1 14:00-15:30, Globex technician 2 10:00-12:00); five parts CAP-40UF "Capacitor 40uF" 10, CTR-24V "Contactor 24V" 3, THM-STD "Thermostat" 0, CMP-CLUTCH "Compressor Clutch" 1, FLT-16 "Filter 16in" 5 (AC-1.1, AC-1.6, AC-5.1, AC-14.4; `MockDataStore.java:30-54`). Confirmed fact.
- Next job id generator (AC-2.6).

## API surface

`@Component public class MockDataStore` with the legacy signatures (`MockDataStore.java:31-95`):

| Method | Signature | Behaviour |
|---|---|---|
| seed | `@PostConstruct public void seed()` | fills the three lists; `LocalDate.now()` for job dates; repeatable at each start |
| technicians | `List<Technician> getAllTechnicians()`, `Optional<Technician> findTechnician(Long)` | read only |
| jobs | `List<Job> getJobsForTechnician(Long)`, `List<Job> getAllJobs()`, `Optional<Job> findJob(Long)` | filter by `technicianId` only; no status filter (AC-1.9; `MockDataStore.java:64-68`) |
| parts | `List<Part> getAllParts()`, `Optional<Part> findPartBySku(String)`, `Optional<Part> findPart(Long)` | read only |
| write | `Job save(Job)`, `Long nextJobId()` | appends to the list; unsynchronised (AC-2.10, ADR-007) |

The legacy members listed in the exclusion list that sit here (none of X1 to X7 is a method of this class) are not applicable. The `DispatchController.dataStore` field (X6) is removed in the controller, not here.

## Data ownership

Owns `technicians`, `jobs`, `parts` (`MockDataStore.java:25-26`). Does not own reservations: the reservation list and the remembered-request map belong to `PartService` (`PartService.java:39-43`). Holds PII-01 (`customerName`) and PII-02 (technician `name`) in process memory only (compliance-map). No database, cache, file or seed file (ADR-005).

## Internals

- Collections: `ArrayList` as in the legacy. Under ADR-007 (open, T-01) no lock is added to `save` or `getAllJobs`; the reservation lock reads `jobs` while booking appends without it (`PartService.java:330-331`, `MockDataStore.java:90-93`). Replicating this is only as safe as the legacy (A-12). Conditional scenarios are in `behavioral-test-scenarios/book-job.md` (BJ-IF-*).
- Id generation: `nextJobId()` returns `jobIdSequence.getAndIncrement()` on an atomic sequence (`backend/src/main/java/com/serviceforge/data/MockDataStore.java:95-97`), so id allocation is atomic while the check-then-save in booking is not. Pinned by `booksAJobForAnAvailableTechnician` (#116) and `listsATechniciansBookedJobs` (#122).
- Validation and error contract: none here; callers throw.
- The seed date uses the run date, so baseline tests that build times from `LocalDateTime.now()` depend on the run date (`regression-baseline.md`, notes); the parity harness freezes the comparison date by diffing after normalising "today" to a token.

## Integration

- Injected into `TechnicianAvailabilityService`, `JobBoardService`, `PartService`, `DefaultReservationCritic` (shared kernel, `modernization/analyse/context-map.md`, "Shared kernel").
- Parity: `r31_getPartsHasUniqueSkuAndPart4And5Availability` (#13) passes unchanged (T-15); the harness diffs `GET /api/technicians`, `GET /api/parts` and `GET /api/jobs` right after a clean start.
