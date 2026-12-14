# Complexity routing table

Status: draft (agent-written, single pass). **Scores are hand-assigned from the inventory.** No coupling or coverage tool was run, so the Coupling and Test coverage columns are judgements, not measurements (NEEDS-EVIDENCE: replace with tool output at T-01).

## Scoring

Each factor is 1–5 (higher = harder or riskier). Total is the sum, 6–30.

- **Compliance:** 5 if the module handles customer names, technician names or reservation `user`/`notes` (PII-01…03); otherwise 1.
- **Framework gap:** 1 same stack and API · 2 same model, version move · 3 same model plus structural change · 4 framework replaced, thin part · 5 framework replaced, stateful screen.
- **NFR criticality:** 5 owns the atomicity guarantee or a pinned budget · 4 one pinned budget · 2 contract shape or screen behaviour only · 1 none.
- **Test coverage:** 1 well covered · 5 uncovered. Frontend calendar and parts screens have no specs (inventory), so they score 5.

## Modes

- **Rewrite with compliance review:** rebuild the module and review PII handling.
- **Rewrite:** rebuild; no mechanical transform keeps the logic.
- **Automated transform:** scripted port plus human review, for modules with no logic.
- **Strangler / Lift-and-shift / Exclude:** zero rows. No module needs a facade, no database exists to shift, and nothing is dropped.

Rule order: compliance 5 forces *Rewrite with compliance review*; otherwise use the least disruptive mode that works.

## Table

| Module | Coupling | Test coverage | Behavioural complexity | Compliance | Framework gap | NFR criticality | Total | Mode | Reasoning |
|---|---|---|---|---|---|---|---|---|---|
| `backend/.../model` | 5 | 2 | 2 | 5 | 2 | 2 | 18 | Rewrite with compliance review | `Job` carries `customerName`; every layer depends on it. |
| `backend/.../dto` | 3 | 2 | 1 | 5 | 2 | 2 | 15 | Rewrite with compliance review | `JobBoardRow` carries customer and technician names. |
| `backend/.../data` | 4 | 3 | 3 | 5 | 2 | 5 | 22 | Rewrite with compliance review | Holds all data; gains the lock (ADR-003). |
| `backend/.../service` (parts) | 3 | 1 | 5 | 5 | 2 | 5 | 21 | Rewrite with compliance review | `PartService`: idempotency, critic, atomicity, `user`/`notes`. |
| `backend/.../service` (scheduling) | 3 | 2 | 4 | 5 | 2 | 5 | 21 | Rewrite with compliance review | 45-minute buffer; `bookJob` race fix. 409 messages echo technician names. |
| `backend/.../controller` | 3 | 1 | 3 | 5 | 3 | 2 | 17 | Rewrite with compliance review | Four controllers merge into one error advice; contract frozen. |
| `backend` app root + config | 1 | 4 | 1 | 1 | 2 | 2 | 11 | Automated transform | `ServiceForgeApplication`, CORS bean. No logic. |
| `frontend` shell, services, models | 3 | 4 | 2 | 1 | 4 | 2 | 16 | Rewrite | Angular modules/services to React; HTTP stays isolated. |
| `frontend` technician-calendar | 2 | 5 | 3 | 5 | 5 | 2 | 22 | Rewrite with compliance review | Booking form takes `customerName`; no specs. |
| `frontend` parts-reservation | 2 | 5 | 4 | 1 | 5 | 2 | 19 | Rewrite | Stateful reserve/confirm/release screen; no specs. |
| `frontend` job-board (+ dashboard, how-it-works) | 2 | 2 | 3 | 5 | 5 | 2 | 19 | Rewrite with compliance review | Shows customer and technician names; 13 specs exist. |
| `mcp-server/src` | 2 | 2 | 3 | 5 | 2 | 4 | 18 | Rewrite with compliance review | Sanitizer decides what PII leaves; `zod` upgrade. |

## Conversion order

1. Parity harness first (T-01).
2. Backend: model/dto → data → services → controllers → app root.
3. MCP server in parallel with the backend (it depends only on response shapes).
4. Frontend: shell/services/models → parts → calendar → job board.
