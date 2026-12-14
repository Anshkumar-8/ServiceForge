# LLD: `frontend/src/app/technician-calendar`

Mode: Rewrite with compliance review (booking input of `customerName`, PII-01). Container: `Web Frontend`. Tasks: T-29, T-32. Features: F-1, F-2. Highest frontend total score (23). Zero baseline test references: the new component tests are the proof.

## Responsibilities

- List technicians as buttons showing the first letter of the name and "name (region)"; highlight the selected one; select the first technician automatically when the list loads (AC-1.4; `frontend/src/app/technician-calendar/technician-calendar.component.html:1-13`, `technician-calendar.component.ts:24-31`).
- Show the selected technician's jobs in a table (Customer, Start, End, Status pill) sorted ascending by `startTime` text; with no jobs show "No jobs scheduled yet." (AC-1.5; `component.html:15-32`, `component.ts:39-47`).
- Replicate AC-1.8: no error handling on technician or job load; a failed load shows nothing and sets no message (`component.ts:25-30`, `43-46`).
- Booking form: Customer name (text), Start time and End time (date-time pickers), "Book job" button; with any field empty show "Fill in customer name, start time, and end time." and call nothing (AC-2.4; `component.html:34-53`, `component.ts:49-53`).
- After success clear the three fields and reload the technician's jobs (AC-2.5; `component.ts:63-69`). On failure show the server `message` or "Could not book this job." (AC-2.8; `component.ts:70-72`); the 409 conflict text is displayed as received (AC-2.7).

## API surface

| Item | Content |
|---|---|
| Component | `export function TechnicianCalendar(): JSX.Element` |
| State | `technicians: Technician[]`, `selectedId: number \| null`, `jobs: Job[]`, `customerName`, `startTime`, `endTime` (strings), `message: string` |
| On mount | `ApiClient.getTechnicians().then(list => { setTechnicians(list); if (list.length) select(list[0].id); }).catch(() => {})` (empty catch is the replicated defect AC-1.8) |
| `select(id)` | set `selectedId`; `ApiClient.getJobsForTechnician(id).then(sortByStartText).then(setJobs).catch(() => {})`; sort is a string comparison on `startTime`, ascending |
| `book()` | if any of the three fields is empty: `setMessage('Fill in customer name, start time, and end time.')`, return; else `ApiClient.bookJob({technicianId: selectedId, customerName, startTime, endTime})`; success clears fields and calls `select(selectedId)`; failure `setMessage(err.message \|\| 'Could not book this job.')` |
| Date-time values | passed as the string the picker yields, unchanged, so the backend `LocalDateTime` parse behaves as in the legacy |

## Data ownership

View state only. `customerName` (PII-01) lives in component state until success or unmount; it is not stored, logged or written to the console.

## Internals

- Validation: only the all-fields-present check (AC-2.4); no format, length or ordering validation in the screen (the backend owns AC-2.3).
- Sorting is by text, not by parsed date, to match AC-1.5 exactly.
- Concurrency: AC-2.10 (no lock on the backend booking path, ADR-007) means a double click can send two requests; the screen does not disable the button because the legacy does not. If T-01 records a fix, a screen-side guard is a separate decision and is not specified here.
- No `dangerouslySetInnerHTML`; React escapes the `message` text, which can contain technician names (PII-02) from the 409 body.
- Tests (T-29, T-32): AC-1.4 buttons, highlight and auto-select; AC-1.5 order and empty text; AC-1.8 failed `getTechnicians` renders no message; AC-2.4 empty fields; AC-2.5 reset and reload; AC-2.7 and AC-2.8 message display with a mocked 409 and a body without `message`.

## Integration

- Calls `ApiClient.getTechnicians`, `getJobsForTechnician`, `bookJob` (`frontend-src-app-services.md`). Hosted by `frontend-src-app-dashboard.md`. Backend routes in `com-serviceforge-controller.md`.
