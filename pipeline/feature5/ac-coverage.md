# Feature 5 â€” AC coverage

| AC | Test | Result |
|---|---|---|
| AC1 | Angular route/build and browser navigation to `#/job-board` | Pass |
| AC2 | `ac52_noFiltersReturnsReadOnlyRowsWithTechnicianNames` | Pass |
| AC3 | `ac53_dateFilterMatchesLocalStartDate` | Pass |
| AC4 | `ac54_statusFilterMatchesExactStatus` | Pass |
| AC5 | `ac55_combinedFiltersApplyTogether` | Pass |
| AC6 | Angular loading state in component; browser initial load | Pass |
| AC7 | `ac57_emptyFilterResultReturns200EmptyList`; browser CANCELLED empty state | Pass |
| AC8 | Angular error state and API error handling in subscription | Pass (implementation; no automated frontend runner) |
| AC9 | `ac59_andContractReadOnlyMethodsAreNotProvidedOnJobBoardRoute` | Pass |
| AC10 | `ac510_invalidDateAndStatusReturnApiError` plus filter tests | Pass |
| AC11 | Angular template labels, `<table>/<th>`, text status; browser snapshot | Pass |
| AC12 | Angular `JobBoardService` uses `environment.apiBaseUrl`; browser API rows rendered | Pass |

Backend raw suite: 127 tests, 0 failures, 0 errors; `mvn test`.
Frontend: `npm run build` succeeded; no frontend test runner is configured.
Sabotage: deliberately changed status predicate to `!=`; matching test failed (`expected 1, got 2`); predicate restored and targeted test passed.
