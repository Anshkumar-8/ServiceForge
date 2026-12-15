# Scenarios: book a job (F-2)

Capability: book a job for a technician under the 45-minute two-sided travel buffer. Modules: `com.serviceforge.controller`, `com.serviceforge.service`, `com.serviceforge.data`, `com.serviceforge.dto`, `com.serviceforge.model`, `frontend/src/app/technician-calendar`, `frontend/src/app/services`. Tasks: T-01 (HUMAN), T-12, T-16, T-18, T-29, T-32.

Anchor key: `#n` is a row of `regression-baseline.md`; `GAP` is a row of `gap-scenarios.md`; `harness` is `parity/run.mjs`. Times in backend scenarios are built from the run date as the baseline does (`TechnicianAvailabilityServiceTest` builds from `LocalDateTime.now()`, `regression-baseline.md` notes).

## Scenarios

| Id | Given | When | Then | ACs covered | Parity anchor |
|---|---|---|---|---|---|
| BJ-01 | technician 3 has no jobs | `POST /api/jobs` with `technicianId` 3, a customer name, a start and an end | 201 with the job (`id`, `technicianId`, `customerName`, `startTime`, `endTime`, `status` SCHEDULED), id is the next job number, and `GET /api/technicians/3/jobs` now lists it | AC-2.1, AC-2.6 | #9 `r28_featureOneModelsStatusBufferAndBookingResponseAreUnchanged`; #116 `booksAJobForAnAvailableTechnician`; #33 `xcheck_integration_bookJobThenListReserveConfirmReleaseRestoresAvailable` |
| BJ-02 | the booking route | `POST /api/jobs` with `technicianId`, `startTime` or `endTime` missing, or `customerName` blank | status and body equal the legacy capture of T-09; NEEDS-EVIDENCE until captured (see EC-02) | AC-2.2 | GAP AC-2.2 (NEEDS-EVIDENCE); harness capture, ADR-015 |
| BJ-03 | technician 1 | booking with end equal to start, then end before start | the service raises `InvalidBookingException` ("End time {end} must be after start time {start}"); the HTTP mapping is 400 with that message in an `ApiError` | AC-2.3 | #114 `rejectsABookingWithZeroLength`; #120 `rejectsABookingWhoseEndIsBeforeItsStart`; HTTP mapping by harness (the baseline pins the exception only) |
| BJ-04 | technician selected | "Book job" with customer, start or end empty | "Fill in customer name, start time, and end time." and no request is sent; the form has Customer name, Start time, End time | AC-2.4 | GAP AC-2.4 (component test) |
| BJ-05 | a mocked successful booking | the answer arrives | the three fields are cleared and `getJobsForTechnician` is called again for the selected technician | AC-2.5 | GAP AC-2.5 (component test) |
| BJ-06 | unknown technician 999; technician 1 with a conflicting job | booking for 999; booking 44 minutes after a job | 404 "No technician with id 999"; 409 naming the technician, the existing window, the requested window and "(including a 45-minute travel buffer)" | AC-2.7 | #127 `throwsForAnUnknownTechnician`; #118 `conflictMessageNamesTheConflictingJob`; #9 (44 minutes is 409, 45 is 201) |
| BJ-07 | a mocked failing booking with a `message`, and one without | the answer arrives | the screen shows the server `message`; otherwise "Could not book this job." | AC-2.8 | GAP AC-2.8 (component test) |
| BJ-08 | technician 1 with a job 09:00-11:00 today | bookings that start 30 minutes after, end 30 minutes before, enclose, sit inside, share a start; exactly 45 minutes after; same window for another technician; the existing job set CANCELLED | conflicts (409) for the first five; allowed at exactly 45 minutes; allowed for another technician; allowed when the existing job is cancelled | AC-2.9 | #115 `rejectsABookingStartingInsideTheTravelBufferAfterAJob`; #123 `rejectsABookingEndingInsideTheTravelBufferBeforeAJob`; #121 `rejectsABookingThatEnclosesAnExistingJob`; #125 `rejectsABookingFullyInsideAnExistingJob`; #119 `rejectsABookingAtAnIdenticalStartTimeAsAnExistingJob`; #117 `rejectsAnOverlapWithADifferentStartTime`; #126 `allowsABookingExactlyOneTravelBufferAfterAJob`; #124 `allowsOverlappingTimesForADifferentTechnician` |
| BJ-09 | the check and the save in `bookJob` | two bookings for one technician run at the same moment (T-12 characterisation test) | NEEDS-EVIDENCE: no deterministic outcome can be asserted; the test records what the legacy does and what the target does and commits both outside the baseline | AC-2.10 | GAP AC-2.10 (NEEDS-EVIDENCE); T-12 |

## Conditional on open decision ADR-007 (T-01, HUMAN)

The decision is not made here. Each scenario runs only after a person records the choice in `adr-log.md`.

| Id | Given | When | Then | ACs covered | Parity anchor |
|---|---|---|---|---|---|
| BJ-IF-REPLICATE | T-01 records replicate | the BJ-09 characterisation test and the baseline run | no lock is added to `bookJob` or `MockDataStore.save`; the recorded concurrent outcome of the target equals the legacy's recorded outcome category (both may admit two overlapping jobs); AC-2.10 stays as written | AC-2.10 | T-12 characterisation (new, outside the lock); ADR-007 |
| BJ-IF-FIX | T-01 records fix | two concurrent bookings for one technician with overlapping windows | the expected outcome (exactly one 201 and one 409) is NEEDS-EVIDENCE until a superseding ADR defines the locking scheme and AC-2.10 is rewritten by a person; the 127 baseline tests must still pass | AC-2.10, AC-2.9 | superseding ADR (not yet written); #115 to #126 must pass unchanged |
