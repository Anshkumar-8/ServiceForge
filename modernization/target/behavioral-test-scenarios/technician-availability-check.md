# Scenarios: check technician availability (F-3)

Capability: ask whether a technician is free in a window without booking. Modules: `com.serviceforge.controller`, `com.serviceforge.service`, `com.serviceforge.data`, `mcp-server/src`. Tasks: T-16, T-18, T-21, T-22. No baseline test pins any AC of this feature: all eight are new target tests (anchored to `gap-scenarios.md`). Anchor key as in `technician-roster.md`.

## Scenarios

| Id | Given | When | Then | ACs covered | Parity anchor |
|---|---|---|---|---|---|
| TA-01 | technician 3 has no jobs | `GET /api/technicians/3/availability?start=2026-12-02T14:00:00&end=2026-12-02T15:00:00` | 200 with `technicianId` 3, `start` and `end` echoed exactly as sent, `available` true, `travelBufferMinutes` 45 | AC-3.1 | GAP AC-3.1; harness replay |
| TA-02 | MCP server in `read` scope with a stub backend | `get_technician_availability` with `technicianId` 3, `start`, `end` | exactly one GET to `/api/technicians/3/availability?start=...&end=...` with both values URL-encoded | AC-3.2 | GAP AC-3.2; reuses the in-memory MCP client harness of `mcp-server/src/confirm.test.ts` (rows #140 to #145 use it) |
| TA-03 | the availability route | `start=abc`; then `end` equal to `start`; then `start` missing | 400 "start and end must be ISO date-times like 2026-12-02T14:00:00"; 400 "End time {end} must be after start time {start}"; the missing-parameter answer equals the T-09 capture and is NEEDS-EVIDENCE until then (EC-03) | AC-3.3 | GAP AC-3.3 (partly NEEDS-EVIDENCE) |
| TA-04 | the tool schema of the upgraded SDK and zod | `technicianId` 0, then `start` "tomorrow" | each call is rejected before any backend call (zero fetches); the exact rejection text of the target equals the legacy capture or the difference goes to a person; NEEDS-EVIDENCE until T-22 captures both | AC-3.4 | GAP AC-3.4 (partly NEEDS-EVIDENCE); T-22; A-13 |
| TA-05 | the target frontend source | a search for any caller of the availability route in non-test `.ts`, `.tsx` and `.html` files | none found; no screen is added (searched term `availability` in `frontend/src`); there is nothing to execute, so the evidence is the recorded search | AC-3.5 | GAP AC-3.5 (NEEDS-EVIDENCE: absence AC); search recorded by T-32 |
| TA-06 | the seeded store | the availability route, then `GET /api/jobs` | the job list is identical before and after; nothing is stored | AC-3.6 | GAP AC-3.6 |
| TA-07 | no technician has id 999 | availability for 999 | 404 "No technician with id 999" | AC-3.7 | GAP AC-3.7 |
| TA-08 | technician 1 has jobs 09:00-11:00 and 14:00-15:30 today | window 11:30-12:30; window 11:45-12:45; the 09:00 job set CANCELLED then window 09:30-10:30 | `available` false; true (exactly 45 minutes); true (cancelled ignored); same formula as booking | AC-3.8, AC-2.9 | GAP AC-3.8; the shared overlap rule is pinned for booking by #115 and #126 |
