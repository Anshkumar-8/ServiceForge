# LLD: backend data (`MockDataStore`)

Routing mode: Rewrite with compliance review. Task T-04. ADR-003, ADR-006.

## Legacy
- `@Component`, seeded in `@PostConstruct`. `ArrayList`s for technicians, jobs, parts; an `AtomicLong` job id sequence; no locking. Reads return unmodifiable views; `save` does `jobs.add`.
- Seed: technicians 1 Jordan Reyes (North), 2 Priya Nair (South), 3 Sam Okafor (East); jobs 1 Acme Corp (tech 1, 09:00–11:00), 2 Northwind Traders (tech 1, 14:00–15:30), 3 Globex (tech 2, 10:00–12:00), dated `now()` at startup, all SCHEDULED; parts 1 `CAP-40UF` ×10, 2 `CTR-24V` ×3, 3 `THM-STD` ×0, 4 `CMP-CLUTCH` ×1, 5 `FLT-16` ×5. No reservations.
- Reservations live in `PartService` (own list, id counter, idempotency map, one `lock`), not in the store.

## Target
- The store owns one `ReentrantLock`. Booking and reservation writes take it. Reads return immutable snapshots.
- Reservations and the idempotency map move into the store so one lock covers both bookings and holds (needed for F2-R13, R27: job status and holds change together).
- Seed data is identical. No database (UP-03).
- The idempotency map stays unbounded (R-10).

## Tests
`BJ-05`, `RP-15`, `CR-16`, and the legacy tests `r19_…`, `ecB_…`, `ecH_…`.
