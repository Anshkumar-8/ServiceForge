# Token-spend forecast

Status: illustrative. **Not measured.** All figures are estimates from source size.

## Basis

Lines come from the inventory: backend main ~1,496, frontend `src/app` ~1,290, MCP `src` ~436 (source only). Sum: 3,222.

Assumption: ~12 tokens per line of source, with a per-module ceiling of 3× for read, write, test and fix.

| Module group | Lines | Ceiling (tokens) |
|---|---|---|
| Backend | 1,496 | 53,856 |
| Frontend | 1,290 | 46,440 |
| MCP server | 436 | 15,696 |
| Tests, harness, CI (estimate) | n/a | 40,000 |
| **Sum** | | **155,992** |

With a 25% reserve: ~194,990 tokens.

## Limits

- NEEDS-EVIDENCE: no run has measured real spend. The 12 tokens/line and 3× factors are assumptions.
- Cache savings are not modelled.
- Test lines (~1,993 backend, ~254 frontend, ~375 MCP) are excluded from the module ceilings.
