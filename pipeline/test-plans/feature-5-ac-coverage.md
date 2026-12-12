# Feature 5 — AC coverage

| AC | Test | Result |
|---|---|---|
| AC1 | `JobBoardComponent AC1 renders the Job Board navigation destination in the application route` | Automated Angular test passes |
| AC2 | `JobBoardComponent AC2 renders required job fields in a read-only table`; `ac52_noFiltersReturnsReadOnlyRowsWithTechnicianNames` | Automated Angular and backend tests pass |
| AC3 | `JobBoardComponent AC3 sends the selected date and restores an unfiltered date when cleared`; `ac53_dateFilterMatchesLocalStartDate` with next-day exclusion | Automated Angular and backend tests pass |
| AC4 | `JobBoardComponent AC4 sends each selected status and All restores the unfiltered status`; `ac54_statusFilterMatchesExactStatus` | Automated Angular and backend tests pass |
| AC5 | `JobBoardComponent AC5 sends date and status together for a combined filter`; `ac55_combinedFiltersApplyTogether` | Automated Angular and backend tests pass |
| AC6 | `JobBoardComponent AC6 shows a loading status while the request is pending without mutation controls` | Automated Angular test passes |
| AC7 | `JobBoardComponent AC7 displays the specified empty state when no jobs match`; `ac57_emptyFilterResultReturns200EmptyList` | Automated Angular and backend tests pass |
| AC8 | `JobBoardComponent AC8 displays API errors and rejects malformed responses without partial rows` | Automated Angular test passes |
| AC9 | `JobBoardComponent AC9 exposes no job mutation controls or write-capable board action`; `ac59_andContractReadOnlyMethodsAreNotProvidedOnJobBoardRoute` | Automated Angular and backend tests pass |
| AC10 | `ac510_invalidDateAndStatusReturnApiError` plus backend filter tests | Backend tests pass; not claimed as frontend coverage |
| AC11 | `JobBoardComponent AC11 labels filter controls, scopes table headers, and exposes status as text` | Automated Angular test passes |
| AC12 | `JobBoardComponent AC12 obtains rows through the injected job board service`; `JobBoardService AC12 reads the configured API base URL with date/status query parameters using GET`; all-jobs GET test | Automated Angular component and HTTP service tests pass |

Backend raw suite: 127 tests, 0 failures, 0 errors; `mvn test`.
Frontend: `npm test` — 13 tests passed in ChromeHeadless; `npm run build` succeeded.
Sabotage: deliberately changed the backend status predicate to `!=`; matching test failed (`expected 1, got 2`); predicate restored and targeted test passed.
