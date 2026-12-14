# Target test strategy

Status: draft.

## Layers

| Layer | What it proves | Tooling | Tag |
|---|---|---|---|
| Parity harness (T-01) | Target answers the same recorded requests as the legacy tag: status, body, allow-listed headers | Script + one request set | [Target intention] ADR-009 |
| Ported backend tests | 127 legacy backend tests pass, or each change is named and human-approved | JUnit, MockMvc | [Confirmed fact] count from inventory |
| Concurrency tests | Reservation atomicity (3 tests in `Feature2ReservationApiTest`, 1 in `ReleaseReservationTest`) and, new, concurrent `bookJob` | `ExecutorService`, `CountDownLatch` | [Confirmed fact] + new |
| Frontend behaviour tests | The scenarios in `behavioral-test-scenarios/` for each screen | Vitest + Testing Library | [Target intention] |
| MCP tests | 36 legacy tests pass; tool-wiring test added for `server.ts` | `node --test` | [Confirmed fact] + new |
| Log-capture test | No customer, technician, `user` or `notes` value in any log line (T-AC-3) | Captured appender | [Target intention] |
| CI gates | Build, lint, test, dependency audit, SAST, secrets | CI workflow | [Target intention] ADR-010, ADR-012 |

## Baseline

- The baseline is the legacy test suite plus the F1–F5 acceptance criteria. `NEEDS-EVIDENCE:` the regression baseline has not been run in this package. The last recorded run (`pipeline/feature4/test-run.txt`) shows 120 backend tests passing; grep now finds 127.
- Gaps in the baseline (no legacy test): `bookJob` concurrency, calendar and parts screens, `TechnicianService` and `PartsService`, `server.ts` wiring, the `@Valid` body on `POST /api/jobs`.

## Rules

1. A scenario is written before the code it covers (R-08).
2. Any parity diff must be approved by a person and recorded in `status.md` (T-AC-1).
3. The harness runs on every PR once T-24 lands.
4. Thresholds for response time and availability are NEEDS-EVIDENCE; no performance test is specified until a baseline is measured.
