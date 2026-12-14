# Scenarios: technician roster and job list (F-1)

Capability: browse technicians and their scheduled jobs. Modules: `com.serviceforge.controller`, `com.serviceforge.data`, `com.serviceforge.model`, `frontend/src/app/technician-calendar`, `frontend/src/app/services`, `frontend/src/app/models`. Tasks: T-14, T-15, T-18, T-26, T-29, T-32.

Anchor key: `#n` is row n of `modernization/document/test-baseline/regression-baseline.md` (locked, 163 tests); `GAP AC-x.y` is the row of `modernization/document/test-baseline/gap-scenarios.md` (not locked, new target tests); `harness` is a replay by `parity/run.mjs` against the legacy tag and the target. These scenarios test the target; E1's scenarios test the legacy and are cited, not restated. Provenance: the owner accepted E1 in chat on 2026-12-14; every gate file reads PENDING.

## Scenarios

| Id | Given | When | Then | ACs covered | Parity anchor |
|---|---|---|---|---|---|
| TR-01 | the target started clean | `GET /api/technicians` | 200 with three technicians `id`, `name`, `region`: Jordan Reyes (North), Priya Nair (South), Sam Okafor (East) | AC-1.1 | no baseline test; GAP AC-1.1; ported probe is the gap row, replayed by the harness against legacy and target (T-18) |
| TR-02 | technician 1 has seed jobs | `GET /api/technicians/1/jobs` | each job has `id`, `technicianId`, `customerName`, `startTime`, `endTime`, `status` among `SCHEDULED`, `COMPLETED`, `CANCELLED` | AC-1.2 | #9 `r28_featureOneModelsStatusBufferAndBookingResponseAreUnchanged` (ported unchanged, T-14) |
| TR-03 | any technician route | `GET /api/technicians/abc` | status and body equal the legacy capture recorded by T-09; NEEDS-EVIDENCE until T-09 runs, see EC-01 in `error-contract-framework-bodies.md` | AC-1.3 | GAP AC-1.3 (NEEDS-EVIDENCE); harness capture, ADR-015 |
| TR-04 | `getTechnicians` returns the three seeded technicians | `TechnicianCalendar` mounts (Vitest) | three buttons with the first letter and "name (region)"; the first technician is selected and highlighted | AC-1.4 | GAP AC-1.4 (component test, T-29, T-32) |
| TR-05 | technician 1 selected, two seed jobs; then technician 3 with none | jobs load | table columns Customer, Start, End, Status pill ordered ascending by `startTime` text; technician 3 shows "No jobs scheduled yet." | AC-1.5 | GAP AC-1.5 (component test) |
| TR-06 | the seeded store | `GET /api/technicians/1/jobs` twice, then `GET /api/jobs` | two jobs for technician 1 (Acme Corp 09:00-11:00, Northwind Traders 14:00-15:30), technician 2 has Globex 10:00-12:00, the lists are identical before and after, and the technician route returns all statuses without filtering | AC-1.6, AC-1.9 | #122 `listsATechniciansBookedJobs` (technician 1 has 2 seed jobs, 3 after booking) |
| TR-07 | no technician has id 999 | `GET /api/technicians/999` and `GET /api/technicians/999/jobs` | both 404 with message "No technician with id 999" in an `ApiError` | AC-1.7 | GAP AC-1.7; #127 `throwsForAnUnknownTechnician` pins the service exception only; harness pins the HTTP body |
| TR-08 | `getTechnicians` rejects, or `getJobsForTechnician` rejects (mocked) | the screen loads | nothing is shown and no error message is set (replicated defect) | AC-1.8 | GAP AC-1.8 (component test; ADR-003 replicated defect) |
