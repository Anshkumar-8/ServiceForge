# Context: Dispatcher MCP gateway

Evidence tier: tier-1 (`modernization/analyse/code-graph-raw.md`, six MCP tool registrations are entry points). Named as a context because it is a separate process with its own state (call budget), its own rules (scope, confirmation, sanitisation) and no shared code with the backend: it is a client of the backend's HTTP API (`mcp-server/src/client.ts:1-5`).

## Responsibility

Expose six tools to an AI model over stdio so a dispatcher can read jobs, availability, stock and reservations, and (in `dispatch` scope) reserve and release parts, with guardrails: a call budget, explicit confirmation for writes, output redaction and injection screening, and a scope switch (`mcp-server/src/server.ts:11-18`, `mcp-server/src/server.ts:40-47`).

## Owned types and data

| Item | Kind | Evidence |
|---|---|---|
| `CallBudget` (used, warned, failures, maxCalls) | state E7 / aggregate A3 | `mcp-server/src/budget.ts:20-63` |
| `Scope` (`read` or `dispatch`) and `parseScope` | enumeration and parser | `mcp-server/src/scope.ts:5-15` |
| `requireConfirmation`, `ToolResult` | confirmation gate and result type | `mcp-server/src/confirm.ts:10-26` |
| `cleanValue`, `cleanString`, `cleanError`, `redact`, `looksLikeInjection`, `DATA_HEADER` | sanitiser | `mcp-server/src/sanitize.ts:10-63` |
| `callBackend`, `mapHttpError`, `ToolError`, `BASE_URL` | HTTP client | `mcp-server/src/client.ts:4-70` |
| Tool registry (`createServer`, `run`, `ok`) | server | `mcp-server/src/server.ts:12-34`, `mcp-server/src/server.ts:44-183` |
| Environment inputs `SERVICEFORGE_SCOPE`, `MAX_CALLS`, `SERVICEFORGE_BASE_URL` | configuration | `mcp-server/src/index.ts:10-11`, `mcp-server/src/client.ts:4` |

## Public surface

Six tools, each an entry point in the graph. Write tools exist only when scope is `dispatch` (`mcp-server/src/server.ts:118`).

| Tool | Backend call | Evidence |
|---|---|---|
| `get_jobs` | `GET /api/jobs` | `mcp-server/src/server.ts:49-59` |
| `get_technician_availability` | `GET /api/technicians/{id}/availability?start&end` | `mcp-server/src/server.ts:61-81` |
| `get_part_stock` | `GET /api/parts/{sku}` or `GET /api/parts` | `mcp-server/src/server.ts:83-96` |
| `list_reservations` | `GET /api/reservations` with optional `sku`, `jobId` | `mcp-server/src/server.ts:98-116` |
| `reserve_part` (dispatch scope) | `POST /api/parts/{sku}/reservations` with `jobId`, `quantity` | `mcp-server/src/server.ts:119-146` |
| `release_part` (dispatch scope) | `DELETE /api/reservations/{id}` | `mcp-server/src/server.ts:148-179` |

Process entry: stdio transport, exits with code 1 when `SERVICEFORGE_SCOPE` or `MAX_CALLS` is invalid (`mcp-server/src/index.ts:7-18`).

## Dependencies on other contexts

- Parts reservation: five of six tools end in its endpoints (see its public surface). The tool description says `list_reservations` returns "id, sku, jobId and quantity" (`mcp-server/src/server.ts:103-104`), but the code returns whatever the backend sends (`mcp-server/src/server.ts:12-14`), which includes `user` and `notes` when present; only emails, card-like numbers and phone-like numbers are redacted (`mcp-server/src/sanitize.ts:38-41`).
- Technician scheduling: `get_technician_availability`.
- Dispatcher job board: `get_jobs`, and a description that points at a `technicianId` field the row does not have (`mcp-server/src/server.ts:68`, `backend/src/main/java/com/serviceforge/dto/JobBoardRow.java:8-13`).
- The backend does not know about scope, confirmation or budget: none of these exist in `backend/src/main` (Not found in source code: searched `confirmed`, `scope`, `budget` case-insensitively in `backend/src/main`; the only hits are the words "job-scoped" and "confirmed" in comments, for example `backend/src/main/java/com/serviceforge/controller/ReservationController.java:17`), so the guardrails bind only clients that go through this process.
- Error mapping gap: `mapHttpError` has cases for 400, 404 and 409 and a default branch; the backend's 503 for an unavailable critic falls to the default text (`mcp-server/src/client.ts:23-32`, `backend/src/main/java/com/serviceforge/controller/ReservationController.java:66-69`). No tool calls the confirm endpoint, so the case is not reachable today.
