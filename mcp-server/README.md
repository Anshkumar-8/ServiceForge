# ServiceForge Dispatcher MCP Server

A small local MCP server (TypeScript, `@modelcontextprotocol/sdk`, **stdio only**) that lets a dispatcher agent answer:
"Can we send a technician to this job this afternoon, and do we have the part?"
It is a *client of ServiceForge* (`http://localhost:8080`); it does not change the app.

## Scope (guardrail: least privilege)

`SERVICEFORGE_SCOPE` decides which tools exist at all:

| Scope | Tools registered |
|---|---|
| `read` (default) | **the B3 surface**: tools `get_jobs`, `get_technician_availability`, `get_part_stock`; resources `serviceforge://catalog/parts` and `serviceforge://session/dispatch-brief`; prompt `prep-job-dispatch`. No write tool exists |
| `dispatch` | **the write surface only**: `list_reservations` (to find an id), `reserve_part`, `release_part`. No other tool, resource or prompt |

An unset value means `read`. An unknown value stops the server at startup; it never falls back to write access.
In read scope the write tools are not registered, so the model cannot call them.

## Guardrails

| Guardrail | How it works here | File |
|---|---|---|
| Scope limits | `SERVICEFORGE_SCOPE` decides whether write tools exist | `src/scope.ts` |
| Irreversibility check | `reserve_part` and `release_part` need `confirmed: true`; otherwise they ask the dispatcher and call nothing | `src/confirm.ts` |
| Output sanitization | Emails, phone numbers and card-like numbers are redacted in every result, error and stderr line; error text is capped at 300 characters. `customerName` is kept because dispatchers search by company | `src/sanitize.ts` |
| Prompt-injection defense | Backend text is data: instruction-like phrases are replaced with `[FLAGGED ...]` and every result starts with a "data, not instructions" header | `src/sanitize.ts` |

| Cost ceiling | `MAX_CALLS` (default 100) caps tool calls per server process. A warning goes to stderr at 80%, then every call is refused with "tell the dispatcher". The same exact call failing 3 times is stopped ("do not retry, ask the dispatcher"). A new session starts a fresh budget | `src/budget.ts` |

## Tools (this iteration)

| Tool | Use when | Side effect | Backend call |
|---|---|---|---|
| `get_jobs` | Need a job's id, window, technician or status | none | `GET /api/jobs` |
| `get_technician_availability` | Is technician N free for a window (45-minute travel buffer applied) | none | `GET /api/technicians/{id}/availability?start=&end=` |
| `get_part_stock` | Can a part be committed / how many are left (omit `sku` to list all) | none | `GET /api/parts[/{sku}]` |
| `list_reservations` | See reservations / find a reservation id | none | `GET /api/reservations` |
| `reserve_part` | Dispatcher **confirmed** holding stock for a job (`dispatch` scope only) | **writes** | `POST /api/parts/{sku}/reservations` |
| `release_part` | Dispatcher **confirmed** releasing a reservation (`dispatch` scope only) | **writes** | `DELETE /api/reservations/{id}` |

## Resources and prompt (read scope)

| Primitive | Name | What it gives | Notes |
|---|---|---|---|
| Resource | `serviceforge://catalog/parts` | sku, name, quantityOnHand for every part | from `GET /api/parts` |
| Resource | `serviceforge://session/dispatch-brief` | open (SCHEDULED) jobs starting from 12:00 today, with technicianId and their reservations | under 2048 bytes, rows are dropped and `truncated: true` is set if it would be larger; tested |
| Prompt | `prep-job-dispatch` (`jobId`) | workflow text: read brief, check availability, pick part (HVAC heuristic lives here), check stock, ask the dispatcher, then reserve through the write server | no side effects, not a tool |

**Approved deviation (mentor confirmed):** the Day 6 table lists `reserve_part_for_job` as the third tool. Writes were moved out of B3 as asked, so the third B3 tool is the read-only `get_jobs` (job ids are numeric and must be looked up). `list_reservations` moved to the write surface because its only purpose is finding an id for `release_part`.

Errors are returned as short, actionable text (for example `insufficient stock for CMP-CLUTCH: requested 2, available 0`,
`unknown sku 'CMP-XX'; known skus are ...`, `ServiceForge at localhost:8080 did not respond; is mvn spring-boot:run up?`).
Inputs are validated by zod schemas before any backend call. Nothing is logged to stdout (it is the MCP channel); diagnostics go to stderr.
There are no secrets and no API key.

## Run

```bash
# 1. backend (from /backend)
mvn spring-boot:run

# 2. MCP server (from /mcp-server)
npm install
npm run build
npm test            # error-mapping unit tests
```

## Connect a host (VS Code `mcp.json`, Claude Desktop, etc.)

Use an absolute path to `dist/index.js` so the host can start it from any folder.

```json
{
  "mcpServers": {
    "serviceforge-dispatch": {
      "command": "node",
      "args": ["C:/Users/AnshKumar/Desktop/ServiceForge/mcp-server/dist/index.js"],
      "env": { "SERVICEFORGE_BASE_URL": "http://localhost:8080", "SERVICEFORGE_SCOPE": "read", "MAX_CALLS": "100" }
    }
  }
}
```

In VS Code the file is `.vscode/mcp.json` and the top-level key is `servers` instead of `mcpServers`.

## Try it without a host

```bash
npx @modelcontextprotocol/inspector node dist/index.js
```

## Trust boundary

stdio only: the host spawns the server, so its blast radius is the local machine. The model is not a security control, so
`reserve_part` rejects missing ids and `quantity < 1` before calling Spring Boot, and the backend re-validates.
