# Risk register

Status: draft. Owner roles are generic.

| ID | Risk | Severity | Owner role | Mitigation | Task |
|---|---|---|---|---|---|
| R-01 | No authentication; `user` is caller-claimed; any caller can release any reservation and read customer and technician names. | High | Product owner | Record the decision; keep 1:1 until decided (ADR-007). | none |
| R-02 | Angular 17 toolchain has known npm advisories. NEEDS-EVIDENCE: count them by running an audit. | High | Frontend lead | Replaced by the React toolchain; audit gate in CI. | T-02, T-18 |
| R-03 | `zod` upgrade may be blocked by SDK compatibility. | High | MCP owner | Upgrade `zod` and SDK together; fall back to a held SDK version and record it. | T-15 |
| R-04 | Maven dependencies were never scanned. | Medium | Backend lead | Add a dependency-audit gate. | T-02 |
| R-05 | Response times are unmeasured; a single lock may cap throughput. | Medium | Backend lead | Measure first (NFR-06); per-part locks only by a new ADR. | T-05 |
| R-06 | Legacy `POST /api/jobs` validation-failure body is unmeasured (A-5). | Medium | Backend lead | Harness captures it before the advice is written. | T-01 |
| R-07 | Screen text drift in the React rewrite. | Medium | Frontend lead | Behaviour scenarios for each screen. | T-19…T-22 |
| R-08 | Calendar and parts screens have no specs today, so there is no baseline to port. | Medium | Frontend lead | Write the scenarios first, then the screens. | T-19, T-20 |
| R-09 | New logging leaks PII. | High | Backend lead | Log-capture test (T-AC-3). | T-12 |
| R-10 | Idempotency map is never evicted and is unbounded. | Low | Backend lead | Preserved; out of scope. Record only. | T-05 |
| R-11 | No concurrency test covers `bookJob` today, so the race fix has no legacy baseline. | Medium | Backend lead | New test (T-AC-2). | T-06 |
| R-12 | Two release styles may confuse clients. | Low | Product owner | Keep both (C-3). | none |
| R-13 | Concurrency regression when the lock moves into the store. | High | Backend lead | Port the three reservation concurrency tests and the release-race test. | T-05 |
