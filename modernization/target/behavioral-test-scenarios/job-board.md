# Scenarios: dispatcher job board (F-4)

Capability: all jobs across technicians with technician name, optionally filtered. Modules: `com.serviceforge.controller`, `com.serviceforge.service`, `com.serviceforge.data`, `com.serviceforge.dto`, `frontend/src/app/job-board`, `frontend/src/app/services`, `frontend/src/app/models`, `mcp-server/src`. Tasks: T-16, T-18, T-23, T-26, T-30, T-32. Anchor key as in `technician-roster.md`. The 13 legacy Karma specs were never run and are not an anchor (`regression-baseline.md`, "Not in the baseline").

## Scenarios

| Id | Given | When | Then | ACs covered | Parity anchor |
|---|---|---|---|---|---|
| JB-01 | the seeded store | `GET /api/jobs` | three rows with exactly `id`, `customerName`, `technicianName`, `startTime`, `endTime`, `status`; no `technicianId` | AC-4.1 | #89 `ac52_noFiltersReturnsReadOnlyRowsWithTechnicianNames` |
| JB-02 | jobs on today and on the next day, mixed statuses | `date` only; `status` only; both; neither | each filter and the combination apply; the screen sends `status` only when not "All"; MCP `get_jobs` takes no arguments and returns all jobs | AC-4.2 | #84 `ac53_dateFilterMatchesLocalStartDate`; #85 `ac54_statusFilterMatchesExactStatus`; #88 `ac55_combinedFiltersApplyTogether`; #155 `tool result: poisoned customerName is flagged, data header is present, nothing is executed` (get_jobs, one GET) |
| JB-03 | the board route | `date=2026-02-30`; `status=OPEN`; `date=2026-2-3` | 400 "date must use YYYY-MM-DD"; 400 "status must be SCHEDULED, COMPLETED, or CANCELLED" | AC-4.3 | #87 `ac510_invalidDateAndStatusReturnApiError` |
| JB-04 | the Job Board route `#/job-board` | the screen opens and Date or Status changes (Vitest) | a Date picker and a Status list (All, Scheduled, Completed, Cancelled) reload the table; columns Customer, Assigned technician, Start, End, Status pill | AC-4.4 | GAP AC-4.4 (component test, T-30) |
| JB-05 | `getJobs` pending; then rejected; then `[]` | the screen renders | "Loading jobs..."; the error text; "No jobs match the selected filters." | AC-4.5 | GAP AC-4.5 |
| JB-06 | POST on the board route; two quick filter changes | request and screen | POST answers 405; the second request aborts the first and only the second result is shown; the board is read-only | AC-4.6 | #83 `ac59_andContractReadOnlyMethodsAreNotProvidedOnJobBoardRoute`; #89 (read-only rows); in-flight replacement by component test (NFR-32) |
| JB-07 | the request fails with a `message`; fails with none; returns a non-list, or rows missing a field, or a status outside the three | the screen renders | the message; "Could not load jobs."; "The jobs response was invalid." and no partial rows | AC-4.7 | GAP AC-4.7 |
| JB-08 | jobs with equal start times; a job whose technician is missing | `GET /api/jobs` | sorted by start time then job id; `date` matches the start date; the missing technician row shows "Unknown technician" | AC-4.8 | #84; #89 `ac52_noFiltersReturnsReadOnlyRowsWithTechnicianNames` |
| JB-09 | the MCP server lists tools | `listTools` is read and `GET /api/jobs` is called | the row shape of JB-01 is the behaviour; the description text of `get_technician_availability` follows the ADR-011 decision below | AC-4.9 | GAP AC-4.9 |

## Conditional on open decision ADR-011 (T-03, HUMAN)

| Id | Given | When | Then | ACs covered | Parity anchor |
|---|---|---|---|---|---|
| JB-IF-REPLICATE | T-03 rejects the fix | `listTools` | the `get_technician_availability` description is byte-identical to the legacy text at `mcp-server/src/server.ts:68`, which says a `technicianId` field exists in the job list (known false, AC-4.9); the harness whitelist is empty | AC-4.9, AC-4.1 | GAP AC-4.9; harness tool-list diff |
| JB-IF-FIX | T-03 confirms the fix | `listTools` and `GET /api/jobs` | the description no longer claims a `technicianId` field; the job row, every tool argument and schema are unchanged; the harness tool-list diff reports exactly this one difference and nothing else; the new wording is NEEDS-EVIDENCE until the person supplies it | AC-4.9, AC-4.1 | T-23 new pin test (outside the lock); ADR-011 |
