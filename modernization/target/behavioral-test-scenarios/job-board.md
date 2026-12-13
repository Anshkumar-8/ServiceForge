# Capability: dispatcher job board (feature F5)
Story S-09. ACs: `pipeline/features/feature-5-dispatcher-job-board.md` AC1–AC12 (`F5-AC<n>`). The screen is read-only. Classification: parity (backend), rewrite-with-parity (screen).

## Scenarios
| Id | Given / When / Then | ACs covered | Parity anchor |
|---|---|---|---|
| JB-01 | Given the app is open, then the main nav has a "Job Board" link and selecting it renders `/job-board` without a reload. | F5-AC1 | `job-board.component.spec.ts` (map at T-01) |
| JB-02 | Given jobs exist, then the board lists customer, technician, start, end and status in a read-only table with column headers. | F5-AC2, F5-AC11 | spec |
| JB-03 | Given a date `YYYY-MM-DD`, then only jobs whose start has that local date show; clearing it restores the unfiltered view. | F5-AC3 | spec; `Feature5DispatcherJobBoardApiTest` |
| JB-04 | Given a status filter, then only matching jobs show; All restores the view. | F5-AC4 | spec |
| JB-05 | Given a date and a status, then both apply and a result matching only one is excluded. | F5-AC5 | spec |
| JB-06 | Given a pending request, then a loading indicator shows and no editing controls are offered. | F5-AC6 | spec |
| JB-07 | Given no matches, then the text "No jobs match the selected filters." shows. | F5-AC7 | spec |
| JB-08 | Given a failed or malformed response, then a visible error shows and no partial rows render. | F5-AC8 | spec |
| JB-09 | Given the board, then it offers no create, edit, assign, reschedule, cancel or release action and issues no write request. | F5-AC9 | spec |
| JB-10 | Given `GET /api/jobs?date=…&status=…`, then 200 with rows sorted by start then id; omitted params return all; an invalid date or status returns 400 `ApiError`. | F5-AC10 | `Feature5DispatcherJobBoardApiTest` (7 tests) |
| JB-11 | Given keyboard use only, then all filter controls are operable, labelled, and status is text, not color alone. | F5-AC11 | spec (partial; NEEDS-EVIDENCE) |
| JB-12 | Given the screen, then data comes only through a service whose base URL is configuration. | F5-AC12 | `job-board.service.spec.ts` |
