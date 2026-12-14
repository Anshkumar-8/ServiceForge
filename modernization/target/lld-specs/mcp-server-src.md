# LLD: `mcp-server/src`

Mode: Rewrite with compliance review (rule-forced by `budget.ts`; the work is an in-place dependency upgrade, not a logic rewrite). Container: `MCP Server` (`target-architecture.md` 4.3). Tasks: T-03 (HUMAN), T-08, T-10, T-21, T-22, T-23, T-24. Features: F-3, F-4, F-5, F-6, F-9, F-10, F-11. Complexity 5 (40 branches); NFR criticality 5.

## Responsibilities

- Expose six tools over stdio as server `serviceforge-dispatch` version `0.1.0` (AC-11.1; `mcp-server/src/server.ts:44-45`, `mcp-server/src/index.ts:1-17`). Unchanged by the upgrade.
- Enforce five guardrails: scope (`scope.ts`), confirmation (`confirm.ts`), call budget (`budget.ts`), output cleaning (`sanitize.ts`), 5000 ms request timeout (`client.ts`) (AC-11.5 to AC-11.10).
- Upgrade in place: `@modelcontextprotocol/sdk` (legacy pin 1.32.2), `zod` (3.25.76), `typescript`, `@types/node` move to versions pinned by T-07 and recorded in `mcp-server/package-lock.json` (T-AC-2, ADR-004; `mcp-server/package.json:13-14`). The `node --test` runner and the five test files stay (36 baseline tests).

## API surface

Tools (names, arguments and call paths are unchanged; T-23 may change one description string, see Internals):

| Tool | Scope | Arguments (zod) | Backend call |
|---|---|---|---|
| `get_jobs` | read | none | `GET /api/jobs` (AC-4.2) |
| `get_technician_availability` | read | `technicianId` positive integer; `start`, `end` matching `^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$` | `GET /api/technicians/{id}/availability?start=..&end=..`, both URL-encoded (AC-3.2, AC-3.4) |
| `get_part_stock` | read | optional trimmed non-empty `sku` | `GET /api/parts/{sku}` or `GET /api/parts` (AC-5.2) |
| `list_reservations` | read | optional trimmed `sku`, optional positive integer `jobId` | `GET /api/reservations?...` (AC-10.1) |
| `reserve_part` | dispatch only | `sku`, `jobId`, `quantity >= 1`, `confirmed` | `POST /api/parts/{sku}/reservations` with `{jobId, quantity}` only when `confirmed === true` (AC-6.2, AC-6.10) |
| `release_part` | dispatch only | `reservationId` positive integer, `confirmed` | `DELETE /api/reservations/{id}`; answer `released: true`, reservation fields, "Released reservation {id}: {quantity} x {sku} returned to available stock." (AC-9.1, AC-9.7) |

Module exports kept: `parseScope(value)`, `WRITE_TOOLS`, `requireConfirmation(confirmed, action)`, `parseMaxCalls(value)`, `CallBudget` (`begin(key)`, `succeeded(key)`, `failed(key)`), `callBackend(path, init, fetchImpl)`, `mapHttpError(status, body)`, `ToolError`, `cleanString`, `cleanValue`, `cleanError`, `redact`, `looksLikeInjection`, `DATA_HEADER`, `INJECTION_MARK`, `REDACTED`, `MAX_ERROR_CHARS`, `createServer(scope, budget)`, `run(budget, key, fn)`, `ok(data)`. The five test files import these names, so they must keep them (T-21).

Settings: `SERVICEFORGE_SCOPE` (read default, dispatch), `MAX_CALLS` (default 100, integer at least 1), `SERVICEFORGE_BASE_URL` (default `http://localhost:8080`, trailing slashes stripped). Invalid scope or `MAX_CALLS` prints the message on stderr and exits with code 1 (AC-11.2; `index.ts:7-15`).

## Data ownership

Persists nothing. The `CallBudget` counters (`used`, `warned`, `failures` map keyed by `tool:JSON(args)`) live in the process and start fresh at every start (AC-11.4; `budget.ts:20-24`). X1 (`callsUsed` getter, `budget.ts:30-32`) has no reader and is not carried, after T-11 confirms no test reads it. Customer names pass through `sanitize.ts` unredacted by decision (`sanitize.ts:7-8`, PII-01); emails, card-like and phone-like numbers are redacted (PII-03, PII-04).

## Internals

- Constants that are equality budgets: `TIMEOUT_MS = 5000` (NFR-02), `DEFAULT_MAX_CALLS = 100` (NFR-03), `MAX_REPEAT_FAILURES = 3` (NFR-04), warning at `Math.ceil(maxCalls * 0.8)` calls, once, on stderr (NFR-05), `MAX_ERROR_CHARS = 300` with `...` appended (NFR-06).
- Order inside `run`: `budget.begin(key)` (hard stop first, then the same-call failure check, then count and 80 percent warning); then `callBackend`; then `ok()` (data header + `cleanValue`); failure maps `ToolError` to `cleanError(message)`, anything else to "unexpected server error" and logs only the cleaned text to stderr (`server.ts:20-34`). Confirmation and budget order: a write tool without `confirmed === true` returns the "Confirmation needed, nothing was changed..." text with `isError` and never reaches `callBackend`; whether that refusal consumes a budget call is read from `server.ts:136-138` when porting and pinned by `reserve_part without confirmation asks the dispatcher and makes no backend call` (#141).
- Error mapping (`mapHttpError`): 400 "invalid request: {detail}. Fix the arguments and try again.", 404 detail or "not found. Check the id or sku and try again.", 409 detail or "conflict with the current ServiceForge state.", other "ServiceForge returned an unexpected error (HTTP {status}). {detail}"; no response gives "ServiceForge at {host} did not respond; is mvn spring-boot:run up?" (AC-11.5). The text "mvn spring-boot:run" stays as in the legacy because the backend run command is unchanged (`target-architecture.md` 4.1).
- Timeout: `AbortController` with `setTimeout(..., 5000)` cleared in `finally`; Node's global `fetch` is used.
- stdout is the MCP channel: no `console.log` anywhere; diagnostics use `console.error` (AC-11.3).
- Concurrency: one Node event loop; counters are plain fields; no lock needed.
- ADR-011 (HUMAN decision T-03, open): if a person confirms the fix, T-23 changes only the `get_technician_availability` description at `server.ts:68` so it no longer says to read a `technicianId` field from the job list; the job row, tool arguments and schemas are unchanged, a new test pins the text, and the harness whitelists exactly this difference. If the person rejects it, the text is replicated verbatim. This spec does not choose; scenario `dispatcher-mcp.md` DM-IF-REPLICATE and DM-IF-FIX cover both.
- A-13 and T-22: capture the schema-rejection text of the upgraded SDK and zod for `technicianId` 0 and `start` "tomorrow" and compare with the legacy capture; a difference goes to a person and is not edited away (AC-3.4).
- Lint and scan: add ESLint (rule set open, A-6) and `npm audit --audit-level=high` to the build; the first audit result is recorded (SEC-2, T-24, T-AC-8).

## Integration

- Inbound: MCP host over stdio (which hosts exist is NEEDS-EVIDENCE). Outbound: HTTP/JSON to `Backend API` only (`com-serviceforge-controller.md`).
- No shared code with the backend; the contract is the 15-route JSON. A backend message change surfaces here through `mapHttpError` tests and the harness.
- Parity: the 36 baseline tests unchanged (T-21), plus harness replay of each tool against legacy and target backends (T-10).
