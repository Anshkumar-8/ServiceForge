# Baseline test and API parity results

Captured on 2026-12-14 from the legacy system at tag `legacy-before-modernization`.

## Existing test suites

| Suite | Result |
|---|---|
| Backend Maven | 127 tests, 0 failures, 0 errors, 0 skipped |
| Angular frontend Karma | 13 tests, 13 success |
| MCP server Node test | 36 tests, 36 pass, 0 fail |

## API parity harness

- Harness: `modernization/parity/parity.py`
- Request set: `modernization/parity/request-set.json`
- Frozen baseline: `modernization/parity/baseline.json`
- Unit tests: 3 pass
- Request set covers technicians, technician jobs, availability, jobs, job board, parts, low stock, one part, reservations, and one invalid booking.

No application code was changed for this baseline task.
