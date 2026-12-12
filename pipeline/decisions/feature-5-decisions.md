# Feature 5 â€” Decision Log

## D1 Read-only API and DTO

`GET /api/jobs` remains read-only and gains optional `date` and `status` query parameters. Results use `JobBoardRow`, resolving technician IDs to names without mutating `Job` or adding write operations.

## D2 Date semantics

Date filtering uses an exact `YYYY-MM-DD` string, strict `LocalDate` parsing, and `Job.getStartTime().toLocalDate()`. Invalid dates return 400 with `ApiError`.

## D3 Status semantics

Status filtering uses exact `JobStatus` enum values. `ALL` is a UI-only sentinel omitted from the HTTP query. Invalid status values return 400 with `ApiError`.

## D4 Angular boundaries

The Job Board is a route and top-nav link. `JobBoardComponent` delegates HTTP access to `JobBoardService`; it contains loading, empty, and error presentation only.
