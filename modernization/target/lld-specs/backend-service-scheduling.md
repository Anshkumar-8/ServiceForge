# LLD: backend scheduling and job-board services

Modules: `TechnicianAvailabilityService`, `JobBoardService`. Routing mode: Rewrite with compliance review. Tasks T-06, T-07. ADR-003.

## Rules to preserve
- `TRAVEL_BUFFER_MINUTES = 45` (`TechnicianAvailabilityService.java:30`). Each job blocks `[start, end + 45 min)`. An exact 45-minute gap is allowed. CANCELLED jobs are ignored. Rule text: `pipeline/rules/overlap-checks.md`.
- `bookJob`: `end <= start` → 400; unknown technician → 404; overlap → 409 with a message naming the technician and the conflicting times.
- Job board: filter by local start date and status; sort by start, then id; invalid date or status → 400.
- Job status is never transitioned by code today (only set in seed).

## Target changes
- `bookJob` takes the store lock for the check-then-insert (C-2, ADR-003). This is the one deliberate behaviour change; it only removes the double-booking race.
- The 409 message still names the technician. Logging must not (PC-02).

## Tests
`technician-availability.md` (TA-*, BJ-*), `job-board.md` (JB-10).
