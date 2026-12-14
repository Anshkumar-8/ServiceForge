# LLD: `frontend/src/app/services`

Mode: Rewrite with compliance review (rule-forced by `parts.service.ts` and `technician.service.ts`). Container: `Web Frontend`. Tasks: T-26, T-32. Features: F-1, F-2, F-4, F-5, F-6, F-8, F-9, F-10. Facade every screen depends on; converts before the screens (conversion step 6). Framework gap 4: Angular `HttpClient` and observables become one `ApiClient` over `fetch`.

## Responsibilities

- Be the only place that calls HTTP (`target-architecture.md` 4.2). The base address `http://localhost:8080/api` is a build-time constant (AC-12.1; `frontend/src/environments/environment.ts:1-4`).
- Reproduce the legacy calls one for one (`frontend/src/app/services/technician.service.ts`, `parts.service.ts`, `job-board.service.ts`).
- Add no timeout and no retry (NFR-17 relative budget: no new timeout, no new retry).
- Surface the server error `message` to the caller so screens can show it or a fixed fallback (AC-2.8, AC-4.7, AC-6.6, AC-8.6, AC-9.5, AC-10.5).

## API surface

```ts
export const API_BASE = 'http://localhost:8080/api'; // build-time constant (AC-12.1)
export class ApiError extends Error { status: number; }  // message = body.message when present

export const ApiClient = {
  getTechnicians(): Promise<Technician[]>,                              // GET /technicians
  getJobsForTechnician(technicianId: number): Promise<Job[]>,           // GET /technicians/{id}/jobs
  bookJob(request: BookJobRequest): Promise<Job>,                       // POST /jobs
  getJobs(date?: string, status?: string, signal?: AbortSignal): Promise<unknown>, // GET /jobs?date&status; status omitted when 'ALL' or empty; result is unknown so the screen can run isJobBoardRows
  getParts(): Promise<Part[]>,                                          // GET /parts
  reserve(sku: string, jobId: number, quantity: number): Promise<PartReservation>, // POST /parts/{encodeURIComponent(sku)}/reservations body {jobId, quantity}
  getReservations(): Promise<PartReservation[]>,                        // GET /reservations (no filter)
  confirm(id: number): Promise<PartReservation>,                        // POST /reservations/{id}/confirm body {}
  release(id: number): Promise<PartReservation>,                        // DELETE /reservations/{id}
};
```

Error rule: a non-2xx response rejects with `ApiError` whose `message` is `body.message` when the body is JSON with a string `message`, else an empty string so the screen's fallback text applies (legacy `err?.error?.message || '<fallback>'`). A network failure rejects with an `ApiError` of status 0 and an empty message.

No method for `GET /parts/low-stock`, the availability route, the job-route reserve or `POST /reservations/{id}/release`: no screen calls them in the legacy (AC-3.5, AC-5.9, AC-7.4, AC-9.8) and none is added.

## Data ownership

None. No cache, no storage. Request and response bodies pass through; they hold PII-01 and PII-02 values in transit and are never logged or written to the console.

## Internals

- Implementation: `fetch` with `Content-Type: application/json` on bodies, `JSON.stringify`, `res.json()` guarded for empty bodies; the DELETE and POST-without-payload calls send `{}` only where the legacy did (`confirm`).
- Query building uses `URLSearchParams`; empty `date` and `status === 'ALL'` are never added (`job-board.service.ts:13-22`).
- Concurrency: `getJobs` accepts an `AbortSignal` so `JobBoardPage` can cancel (NFR-32); other calls are not cancellable, as in the legacy.
- Tests (T-26, T-32): a mocked `fetch` asserts method, URL, body and header for each call; `status=ALL` omitted; sku URL-encoded; error mapping; the base constant equals `http://localhost:8080/api` (AC-12.1). The legacy `job-board.service.spec.ts` titles (not run) are a checklist, not a baseline.

## Integration

- Used by `frontend-src-app-technician-calendar.md`, `frontend-src-app-job-board.md`, `frontend-src-app-parts-reservation.md`. Calls `com-serviceforge-controller.md` routes over HTTP/JSON, subject to the CORS rule of `com-serviceforge.md`. Types from `frontend-src-app-models.md`.
