# Feature 5 � Dispatcher Job Board ADR

- **Context:** Dispatchers need a read-only view across all jobs, with date and status filtering, while existing job data may only identify a technician by ID.
- **Decision:** Add read-only job-board rows returned by `GET /api/jobs` with optional `date` and `status` query parameters; resolve technician names through `MockDataStore.findTechnician`, and add an Angular `JobBoardComponent` plus `JobService` behind the existing router. Filtering happens in the backend from the mock store, and unknown/malformed filter values return 400 with `ApiError`; UI controls make no write calls.
- **Why:** A server-side filtered response keeps the API contract explicit, avoids adding mutable job operations, and gives the Angular screen one service-mediated data flow from the existing in-memory source of truth.
- **Impact:** The existing `GET /api/jobs` endpoint remains read-only but its response shape gains `technicianName`; `JobService` is used only for reads; the top navigation and dashboard router expose `/job-board`; no Job or store mutation is introduced.

**Risk:** A date filter could use timezone-dependent parsing and hide or include the wrong local start date.

**Response:** Parse and validate `date` strictly as ISO local `YYYY-MM-DD` and compare only `Job.getStartTime().toLocalDate()`; reject invalid values with 400 and preserve local date-time values from the mock store.
