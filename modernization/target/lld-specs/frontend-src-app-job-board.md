# LLD: `frontend/src/app/job-board`

Mode: Rewrite with compliance review (`customerName` displayed, PII-01). Container: `Web Frontend`. Tasks: T-30, T-32. Features: F-4. Framework gap 5: RxJS `switchMap`-style cancellation becomes an aborted fetch (NFR-32).

## Responsibilities

- Show all jobs in a read-only table with a Date picker and a Status list (All, Scheduled, Completed, Cancelled); changing either reloads; columns Customer, Assigned technician, Start, End, Status pill (AC-4.4; `frontend/src/app/job-board/job-board.component.html:11-52`).
- Show three states: "Loading jobs..." while pending, the error text on failure, "No jobs match the selected filters." when empty (AC-4.5; `job-board.component.html:28-31`, `54`).
- Replace an in-flight request when a new one starts (AC-4.6; `job-board.component.ts:47-52`).
- Show the server `message`, or "Could not load jobs."; show "The jobs response was invalid." when the reply is not an array of rows with the six fields and a known status (AC-4.7; `job-board.component.ts:6-26`, `53-66`).
- No mutation controls (baseline `ac59_andContractReadOnlyMethodsAreNotProvidedOnJobBoardRoute`, #83, pins the route; the screen has no write action).
- Keep labelled controls and scoped table headers (NFR-21 is NEEDS-EVIDENCE, relative budget: no less accessible than the legacy; the legacy has one `aria-labelledby`).

## API surface

| Item | Content |
|---|---|
| Component | `export function JobBoardPage(): JSX.Element` |
| State | `jobs: JobBoardRow[]` (initial `[]`), `dateFilter: string` ('' ), `statusFilter: 'ALL' \| JobStatus` ('ALL'), `loading: boolean`, `errorMessage: string` |
| Guard | `export function isJobBoardRows(value: unknown): value is JobBoardRow[]`: array and every element an object with `id` number, `customerName`, `technicianName`, `startTime`, `endTime` strings, `status` one of `SCHEDULED`, `COMPLETED`, `CANCELLED`; a port of `job-board.component.ts:6-26` |
| Load | `loadJobs()`: abort the previous `AbortController`; set `loading=true`, `errorMessage=''`, `jobs=[]`; call `ApiClient.getJobs(date || undefined, statusFilter, signal)`; on a value failing the guard set `errorMessage='The jobs response was invalid.'`; on success set rows; on error set `err.message \|\| 'Could not load jobs.'`; an aborted request sets no state |
| Effect | `useEffect(() => { loadJobs() }, [dateFilter, statusFilter])` with cleanup that aborts; the legacy loads on init and on each change |
| Query | `date` sent only when non-empty; `status` sent only when not `ALL` (AC-4.2; `frontend/src/app/services/job-board.service.ts:13-22`) |

## Data ownership

View state only. Rows carry PII-01 (`customerName`) and technician names (PII-02) in component memory; nothing is persisted or written to storage or console.

## Internals

- Cancellation: `AbortController.abort()` on a new load and on unmount; an `AbortError` is swallowed so a stale response can never overwrite a newer one (replaces the legacy `unsubscribe`, NFR-32).
- Rendering escapes text by default; no `dangerouslySetInnerHTML` (SEC-6).
- No retry and no timeout is added in the screen (NFR-17 relative budget).
- AC-4.9 is an MCP text concern and not rendered here.
- Tests (T-30, T-32, new, outside the lock; the 13 Karma specs `job-board.component.spec.ts:L62` to `L205` are not ported as a baseline because they never ran, but their titles are a checklist): AC-4.4 controls and columns, AC-4.5 three states, AC-4.6 second request aborts the first (spy on `AbortController`), AC-4.7 three error texts, no write controls.

## Integration

- Calls `ApiClient.getJobs` only (`frontend-src-app-services.md`) which calls `GET /api/jobs` (`com-serviceforge-controller.md`). Types from `frontend-src-app-models.md`.
- Parity: harness replays `GET /api/jobs?date=&status=`; component behaviour is proved by the new Vitest tests.
