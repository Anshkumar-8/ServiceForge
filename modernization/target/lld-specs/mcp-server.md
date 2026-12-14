# LLD: dispatcher MCP server

Module: `mcp-server/src`. Routing mode: Rewrite with compliance review. Tasks T-14…T-17. ADR-005, ADR-010.

## Legacy
- ESM, TypeScript ^5.6, `@types/node` ^22, target ES2022, NodeNext, strict. `@modelcontextprotocol/sdk` 1.32.2 and `zod` 3.25.76, both pinned (`mcp-server/package.json:13-14`).
- stdio transport; stdout is the protocol channel, diagnostics go to stderr.
- Tools: `get_jobs`, `get_technician_availability`, `get_part_stock` (optional sku), `list_reservations` (sku, jobId). In scope `dispatch` only: `reserve_part` (`confirmed` gate, `POST /api/parts/{sku}/reservations`), `release_part` (`confirmed` gate, `DELETE /api/reservations/{id}`).
- Resources: none. Prompts: none.
- `client.ts`: global `fetch`, 5 s timeout, base URL from `SERVICEFORGE_BASE_URL` (default `http://localhost:8080`). 400/404/409 mapped to friendly text; anything else, including 503, becomes "unexpected error (HTTP n)".
- Env: `SERVICEFORGE_SCOPE` (`read` default or `dispatch`; invalid exits), `MAX_CALLS` (default 100).
- Guardrails: `budget.ts`, `confirm.ts`, `sanitize.ts`, `scope.ts`.
- Registered in `.mcp.json` as `serviceforge-dispatch`; a plugin copy exists at `plugins/review-tools/.mcp.json`. NEEDS-EVIDENCE: whether the two entries are identical.

## Target
- Node 22; upgrade `zod` and the SDK together; keep names, schemas, scope gating, confirm gates, timeout and budget.
- Add a tool-wiring test for `server.ts` (MC-11); today only the guardrail modules and `client.ts` are tested (36 tests).
- No resources or prompts are added (ADR-005).

## Tests
`dispatcher-mcp.md` MC-01…MC-11.
