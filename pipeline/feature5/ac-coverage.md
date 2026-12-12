# Feature 5 — AC coverage

| AC | Test | Result |
|---|---|---|
| AC1 | Browser navigation to `#/job-board` | Manual only; no automated Angular test |
| AC2 | `ac52_noFiltersReturnsReadOnlyRowsWithTechnicianNames`; browser rendering | Backend pass; UI manual only |
| AC3 | `ac53_dateFilterMatchesLocalStartDate` with a next-day job | Pass |
| AC4 | `ac54_statusFilterMatchesExactStatus` | Pass |
| AC5 | `ac55_combinedFiltersApplyTogether` | Pass |
| AC6 | Loading state implementation; browser initial load | Manual only; no automated Angular test |
| AC7 | `ac57_emptyFilterResultReturns200EmptyList`; browser CANCELLED empty state | Backend pass; UI manual only |
| AC8 | Angular error state and malformed response handling | Gap: no automated Angular component test |
| AC9 | `ac59_andContractReadOnlyMethodsAreNotProvidedOnJobBoardRoute`; read-only UI | Backend pass; UI manual only |
| AC10 | `ac510_invalidDateAndStatusReturnApiError` plus filter tests | Pass |
| AC11 | Angular template labels, `<table>/<th>`, text status; browser snapshot | Manual only; keyboard/accessibility behavior not automated |
| AC12 | `JobBoardService` uses `environment.apiBaseUrl`; browser API rows rendered | Manual only; no automated Angular integration test |

Backend raw suite: 127 tests, 0 failures, 0 errors; `mvn test`.
Frontend: `npm run build` succeeded; no frontend test runner is configured. UI-only criteria without automated coverage are explicitly recorded as gaps/manual evidence, not test passes.
Sabotage: deliberately changed status predicate to `!=`; matching test failed (`expected 1, got 2`); predicate restored and targeted test passed.
