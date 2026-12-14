# Capability: technician availability and booking (feature F1)
Story S-01, S-02, S-03. Feature 1's Definition of Done is prose with three clauses (`pipeline/features/feature-1-technician-availability.md`, row "Definition of Done"): **F1-a** a technician can be booked for a job; **F1-b** a technician's jobs can be listed; **F1-c** overlapping bookings for the same technician are rejected with a clear conflict error. Each job blocks `[start, end + 45 min)`; an exact 45-minute gap is allowed; CANCELLED jobs are ignored (`TechnicianAvailabilityService.java:30` for the constant). Classification: parity, except where marked **change**.

## Scenarios
| Id | Given / When / Then | ACs covered | Parity anchor |
|---|---|---|---|
| TA-01 | Given the seed, when `GET /api/technicians`, then 200 and three technicians (Jordan Reyes, Priya Nair, Sam Okafor). | F1-b | `TechnicianAvailabilityServiceTest` (14 tests; map at T-01) |
| TA-02 | Given technician 1, when `GET /api/technicians/1`, then 200; for an unknown id, 404 `ApiError`. | F1-b | map at T-01 |
| TA-03 | Given technician 1, when `GET /api/technicians/1/jobs`, then 200 with that technician's jobs; unknown id gives 404. | F1-b | map at T-01 |
| TA-04 | Given a free slot, when `GET /api/technicians/{id}/availability?start&end`, then 200 with `{technicianId, start, end, available, travelBufferMinutes}` and `available` true. | F1-a | map at T-01 |
| TA-05 | Given a slot inside an existing job, then `available` is false. | F1-c | map at T-01 |
| TA-06 | Given a slot starting exactly 45 minutes after a job ends, then `available` is true; 44 minutes after, false. | F1-c | map at T-01 |
| TA-07 | Given a CANCELLED job in the slot, then the slot counts as available. | F1-c | map at T-01 |
| TA-08 | Given a bad ISO value or `end <= start`, then 400 `ApiError`; unknown technician gives 404. | F1-b | map at T-01 |
| BJ-01 | Given a free slot, when `POST /api/jobs` with a valid body, then 201 and the saved `Job` with status SCHEDULED. | F1-a | map at T-01 |
| BJ-02 | Given `end <= start`, then 400. | F1-a | map at T-01 |
| BJ-03 | Given an unknown technician, then 404. | F1-a | map at T-01 |
| BJ-04 | Given an overlapping slot (including the 45-minute buffer), then 409 and the message names the technician and the conflicting times. | F1-c | `pipeline/bugfixes/bugfix-1-overlapping-booking.md` |
| BJ-05 | Given two concurrent bookings for the same free slot, then exactly one returns 201 and one returns 409. **Change:** legacy `bookJob` is not synchronized, so this can double-book today (ADR-003, C-2). | T-AC-2 | none: no legacy test covers it (R-11) |
| BJ-06 | Given `customerName` blank or a required field missing, then 400. The body shape is the legacy one until C-1 is decided (A-5). | F1-a | none (NEEDS-EVIDENCE: measure at T-01) |
| TA-09 | Given the technician select and the job table on the dashboard, when a technician is chosen, then their jobs show; the booking form posts a new job and the table refreshes. | F1-a, F1-b | none: no frontend spec exists (R-08) |
