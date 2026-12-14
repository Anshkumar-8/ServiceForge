# Capability: dispatcher MCP server (features F3, F4, F5 touchpoints)
Story S-10. Source facts: `mcp-server/src/server.ts`, `client.ts`, `budget.ts`, `confirm.ts`, `sanitize.ts`, `scope.ts`, `index.ts`. The server has tools only; there are no resources or prompts (none are added). ACs: `F3-T12`, `F3-T13`, plus T-AC-4. Classification: parity.

## Scenarios
| Id | Given / When / Then | ACs covered | Parity anchor |
|---|---|---|---|
| MC-01 | Given `SERVICEFORGE_SCOPE` unset or `read`, when the tool list is requested, then only `get_jobs`, `get_technician_availability`, `get_part_stock`, `list_reservations` are registered. | F3-T12 | `scope.test.ts` (5) |
| MC-02 | Given scope `dispatch`, then `reserve_part` and `release_part` are also registered; their descriptions say they WRITE and need explicit confirmation. | F3-T12 | `scope.test.ts`, `confirm.test.ts` |
| MC-03 | Given `SERVICEFORGE_SCOPE` has an invalid value, then the process exits. | none (legacy behaviour) | `scope.test.ts` |
| MC-04 | Given a write tool called without `confirmed: true`, then it refuses and sends no backend request. | F3-T12 | `confirm.test.ts` (6) |
| MC-05 | Given `release_part` with a valid id and `confirmed: true`, then it returns success text including sku and quantity; with an unknown id it returns the backend 404 text as error text and keeps running. | F3-T13 | `client.test.ts` (7) |
| MC-06 | Given the backend returns 400, 404 or 409, then the client maps each to a friendly message; any other status (including 503) becomes "unexpected error (HTTP n)". | none (legacy behaviour) | `client.test.ts` |
| MC-07 | Given no reply within 5 seconds, then the call aborts with an error and no hang. | none (legacy behaviour) | `client.test.ts` |
| MC-08 | Given `MAX_CALLS` (default 100), then a warning shows at 80% and calls stop at the cap; three identical failures also stop calls. | none (legacy behaviour) | `budget.test.ts` (6) |
| MC-09 | Given tool output containing an email, phone or card pattern, then it is redacted and `DATA_HEADER` is prepended; prompt-injection phrases are flagged. | T-AC-4 | `sanitize.test.ts` (12) |
| MC-10 | Given any run, then stdout carries only the protocol; diagnostics go to stderr. | none (legacy behaviour) | none: no test (NEEDS-EVIDENCE) |
| MC-11 | Given the `zod` upgrade, then every tool's input schema accepts and rejects the same inputs as before. | C-6 | none: no tool-wiring test for `server.ts` exists; write at T-15 |
