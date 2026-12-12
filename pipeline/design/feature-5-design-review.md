# Feature 5 — Dispatcher Job Board Design Review

## ASK

- Does the design meet the need: it shows every required field and applies date/status filters.
- Is the key rule clear: date means the local start date, status is an exact enum, and there are no write operations.
- What happens with no matches: the API returns 200 `[]`; the UI shows a visible empty state.
- What happens with bad input: invalid date or status returns 400 with `ApiError`.

## CHALLENGE

- **Cost: Low — UI discoverability.** The ADR changes the existing router/navigation. Evidence: `frontend/src/app/app.module.ts` and `app.component.html`. Proposed decision: add a hash-route `job-board` and a labeled top-nav link.
- **Cost: Low — Response shape.** Existing `/api/jobs` already exists and returns raw `Job` rows. Evidence: `DispatchController.getJobs()` and `Job.getTechnicianId()`. Proposed decision: add a dedicated DTO row containing `technicianName` rather than changing the mutable `Job` model.
- **Cost: Low — Status validation.** Repeated enum parsing could vary by controller. Proposed decision: parse status in a service method with a strict allow-list and return `ApiError` for other values.
- **Cost: Medium — Invalid date strings.** Spring or Java parsing can accept unwanted formats if not strict. Proposed decision: require exactly `^[0-9]{4}-[0-9]{2}-[0-9]{2}$` and `LocalDate.parse`, returning 400 for all parse failures.
- **Cost: Low — Empty/error states.** A subscription may leave stale rows visible after a failed request. Proposed decision: clear rows before a request and set separate loading/error/empty state fields.
- **Cost: Low — Accessibility.** A table and filter controls need labels and text status. Proposed decision: use a labeled date input, labeled select, `<table>/<th>` headers, and status text pills.

## DECIDE

**Improve** the design before implementation. The ADR is aligned with the read-only spec, but the implementation must use a DTO rather than mutate `Job`, and must clear stale rows on loading/error. No other human decisions are required.

Unanswered questions for the human: None.
