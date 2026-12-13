# Capability: personal data (cross-feature)
Story S-12. Flows PII-01…PII-04 in `target-architecture.md` §7. Legacy logs nothing (inventory: no logger, `System.out` or `console` calls in backend main or frontend app code; `console.error` in `mcp-server` only), so every scenario here guards the new logging (ADR-011). Classification: new scope.

## Scenarios
| Id | Given / When / Then | ACs covered | Parity anchor |
|---|---|---|---|
| PC-01 | Given a booking with customer name "Acme Corp", when the request completes, then no log line contains "Acme Corp". | T-AC-3 | none (new) |
| PC-02 | Given a 409 overlap whose message names a technician, then the log line for the request contains no technician name. | T-AC-3 | none (new) |
| PC-03 | Given a reservation with `user` "dispatcher-1" and `notes` "call before arrival", then no log line contains either value. | T-AC-3 | none (new) |
| PC-04 | Given a log line for any request, then it carries method, path, status and duration, and no body. | T-AC-3 | none (new) |
| PC-05 | Given `GET /api/jobs`, then customer and technician names are still in the response body (the contract is unchanged; the exposure is risk R-01). | R-01 | map at T-01 |
