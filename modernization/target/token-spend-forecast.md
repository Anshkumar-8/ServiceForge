# Token spend forecast (E2 Step 2)

**Every figure in this document is illustrative.** None is a measurement; no agent run has been timed or counted. The coefficients below are planning placeholders chosen by the planner (Target intention) and should be replaced by measured values after the first sprint.

## Forecast

### Formula

For each module:

`ceiling(module) = lines x (12 + 14 x r) x p x 1.25 + 8000`

- `lines` is the production line count of the module from `modernization/target/module-scores-raw.md` (Confirmed fact). It counts source files only; the `how-it-works` template is not in the count.
- `12` is an illustrative input tokens per line (reading source and specs), `14` an illustrative output tokens per line scaled by `r`.
- `r` (rewrite factor) by mode, illustrative: Lift-and-shift 0.2, Automated transform 0.6, Rewrite 1.2, Rewrite with compliance review 1.2.
- `p` (passes) by mode, illustrative: Lift-and-shift 1, Automated transform 1, Rewrite 2, Rewrite with compliance review 3 (build, parity fix, compliance review).
- `1.25` is an illustrative retry allowance; `8000` an illustrative fixed context cost per module (loading the architecture section, ADRs and AC tables).

Cross-cutting allowance (parity harness, T-08 to T-12, and release checks, T-36): 40,000 tokens, illustrative.

### Per-module ceilings (illustrative)

| Module | Mode | Lines | r | p | Ceiling (tokens, illustrative) | Batch |
|---|---|---|---|---|---|---|
| `com.serviceforge` | Lift-and-shift | 27 | 0.2 | 1 | 8,500 | B2 |
| `com.serviceforge.model` | Rewrite with compliance review | 237 | 1.2 | 3 | 33,600 | B2 |
| `com.serviceforge.dto` | Rewrite with compliance review | 220 | 1.2 | 3 | 31,800 | B2 |
| `com.serviceforge.data` | Rewrite with compliance review | 98 | 1.2 | 3 | 18,600 | B2 |
| `com.serviceforge.service` | Rewrite with compliance review | 581 | 1.2 | 3 | 70,700 | B3 |
| `com.serviceforge.controller` | Rewrite with compliance review | 333 | 1.2 | 3 | 44,000 | B3 |
| `mcp-server/src` | Rewrite with compliance review | 174 | 1.2 | 3 | 26,800 | B4 |
| `frontend/src/app` | Rewrite | 51 | 1.2 | 2 | 11,700 | B5 |
| `frontend/src/app/models` | Rewrite with compliance review | 46 | 1.2 | 3 | 13,000 | B5 |
| `frontend/src/app/services` | Rewrite with compliance review | 82 | 1.2 | 3 | 16,900 | B5 |
| `frontend/src/app/dashboard` | Automated transform | 8 | 0.6 | 1 | 8,200 | B6 |
| `frontend/src/app/how-it-works` | Automated transform | 25 | 0.6 | 1 | 8,600 | B6 |
| `frontend/src/app/technician-calendar` | Rewrite with compliance review | 75 | 1.2 | 3 | 16,100 | B7 |
| `frontend/src/app/job-board` | Rewrite with compliance review | 69 | 1.2 | 3 | 15,500 | B7 |
| `frontend/src/app/parts-reservation` | Rewrite | 102 | 1.2 | 2 | 15,300 | B7 |

Sum of module ceilings: about 339,300 tokens (illustrative). With the cross-cutting allowance: about 379,000 tokens (illustrative). The module ceilings are small because the formula counts lines, not tests or documents; the 163 ported tests, the 61 new tests and the harness are inside the allowance only roughly. Expect the real figure to differ in either direction.

### Batch groupings (illustrative)

Batches follow the conversion order in `complexity-routing-table.md` so that each batch shares one context prefix.

| Batch | Contents | Shared prefix |
|---|---|---|
| B1 | Decisions and harness (T-01 to T-12) | `target-architecture.md` sections 4 and 6, `adr-log.md`, `gap-scenarios.md` |
| B2 | Backend core: root, model, dto, data | section 4.1, ADR-002, ADR-005, the model and DTO source |
| B3 | Backend service and controller | section 4.1, ADR-006, ADR-007, ADR-013, ADR-015, `business-rules.md` |
| B4 | MCP server | section 4.3, ADR-004, ADR-011, `mcp-server/src` |
| B5 | Frontend foundation: shell, models, services | section 4.2, ADR-003, AC-12 and AC-1 tables |
| B6 | Low-risk transforms: dashboard, how-it-works | ADR-018, AC-12 and AC-13 tables |
| B7 | Screens: calendar, job board, parts reservation | ADR-010, ADR-012, AC-1, AC-4, AC-6, AC-8 tables |

### Cache targets (illustrative)

- The shared prefix of each batch (architecture sections, ADR texts, AC tables) is loaded first and unchanged within the batch so that later calls in the batch can reuse it. An illustrative target is that at least 80 percent of input tokens after the first call of a batch come from cache; this is a goal to check against real usage, not a result.
- Spec text that changes between tasks (task rows, current source file) comes after the prefix.

### Ceilings and stop rule

- A module that reaches 1.5 times its illustrative ceiling stops and is reported to the delivery lead with its task id instead of continuing a retry loop (Target intention).
- Replace the formula's coefficients with measured values after B2 completes and re-issue this document; until then it is a planning aid only.
