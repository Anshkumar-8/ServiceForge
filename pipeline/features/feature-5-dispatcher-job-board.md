# Feature 5 â€” Dispatcher Job Board

| Field | Value |
|---|---|
| **Status** | Candidate-built / in progress |
| **One-line intent** | Provide dispatchers with a read-only job board that filters jobs by date and status. |
| **Depends on** | Feature 1, decision â€œoverlap detection uses buffered intervals (supersedes the exact-start-time check)â€ for the existing job/status data model; Feature 2, D14 (â€œGET /api/jobs/{id} style job reads and the job CANCELLED transition are not exposed by an endpointâ€) to keep this feature read-only. |
| **In scope** | A discoverable dispatcher-facing Angular Job Board screen; a service-mediated `GET /api/jobs` request; display of customer name, assigned technician name, scheduled start, scheduled end, and status for every returned job; date and status filters; loading, empty, and error states; an API that accepts optional date and status query parameters. |
| **Out of scope** | Job creation, editing, assignment changes, rescheduling, cancellation, technician reassignment, reservation changes, row actions, and any write endpoint. |
| **User experience** | The screen is reachable from the main top navigation as â€œJob Board.â€ It presents a filter row with a date input and status dropdown, plus a read-only table. Date filtering is by the job's local scheduled start date (`YYYY-MM-DD`). Status options are All, SCHEDULED, COMPLETED, and CANCELLED. Applying filters updates the displayed rows; clearing or choosing All restores the unfiltered value. |
| **Definition of Done** | AC1-AC12 are passing; the Job Board is discoverable in Angular and lists the required fields; date and status filters return only matching jobs; combined filters work; no filter returns all jobs; loading, empty, and API-error states are visible; the API validates status and date inputs and exposes read-only behavior only; the feature has passing backend and frontend tests mapped to every acceptance criterion. |

## User experience and acceptance criteria

- **AC1 Discoverability:** the main navigation contains a â€œJob Boardâ€ link, and selecting it renders the Job Board route without leaving or reloading the application.
- **AC2 Initial list:** when jobs exist, the board shows customer name, assigned technician name, start time, end time, and status in a read-only table.
- **AC3 Date filter:** selecting `YYYY-MM-DD` causes the board to show only jobs whose scheduled start time has that local date; clearing the date restores the date-unfiltered view.
- **AC4 Status filter:** selecting All or a SCHEDULED/COMPLETED/CANCELLED status updates the list to include only matching jobs; All restores the status-unfiltered view.
- **AC5 Combined filters:** date and status filters are applied together, and a result matching only one filter is excluded.
- **AC6 Loading state:** while a request is pending, the board shows an unobtrusive loading indicator or text and does not offer editing controls.
- **AC7 Empty state:** when the API returns no matching jobs, the board shows â€œNo jobs match the selected filters.â€
- **AC8 Error state:** if the API request fails or returns malformed data, the board shows a visible error message and does not render partial job rows.
- **AC9 Read-only boundary:** the board provides no create, edit, assign, reschedule, cancel, or release action and makes no write request.
- **AC10 API contract:** `GET /api/jobs?date=YYYY-MM-DD&status=STATUS` returns 200 with matching read-only job rows; omitted parameters return all jobs. Invalid date or status values return 400 with an `ApiError` body; unknown technicians or malformed data must not produce an unbounded 500 response.
- **AC11 Accessibility:** filter controls have associated labels, the table has column headers, status is textâ€”not color aloneâ€”and keyboard users can operate all controls.
- **AC12 API integration:** Angular obtains data only through an injected service and renders backend results through the Job Board component; the service reads the API base URL from `environment.apiBaseUrl`.

## Acceptance criteria index

| AC | Outcome |
|---|---|
| AC1 | Job Board is discoverable and accessible from main navigation. |
| AC2 | Initial board lists customer, technician, start, end and status. |
| AC3 | Date filtering uses the local scheduled start date. |
| AC4 | Status filtering matches exact status or All. |
| AC5 | Date and status filters combine. |
| AC6 | Loading state is visible during requests. |
| AC7 | Empty state is visible for no matches. |
| AC8 | Error state is visible on API failure. |
| AC9 | The UI provides no job mutation actions. |
| AC10 | API validates date/status and returns 200 or 400. |
| AC11 | Controls and table are accessible. |
| AC12 | Angular uses the service and environment API base URL. |

## Artifacts this feature touches

- Backend: `backend/src/main/java/com/serviceforge/dto/JobBoardRow.java`, `backend/src/main/java/com/serviceforge/service/JobBoardService.java`, `backend/src/main/java/com/serviceforge/controller/DispatchController.java`
- Frontend: `frontend/src/app/app.module.ts`, `frontend/src/app/app.component.html`, `frontend/src/app/models/job-board.model.ts`, `frontend/src/app/services/job-board.service.ts`, `frontend/src/app/job-board/job-board.component.ts`, `frontend/src/app/job-board/job-board.component.html`, `frontend/src/app/job-board/job-board.component.css`
- Tests: to be filled in by the tester agent.
