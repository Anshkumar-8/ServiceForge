# Modernization plan

Status: draft. Sprints are relative units. No durations or team size are given (NEEDS-EVIDENCE).

## Approach

Rebuild in place, no parallel run, no strangler facade (see the routing table: zero rows). Parity is proved by the harness (ADR-009). Each stage runs through `pipeline/orchestration.md`.

## Epics

| EPIC | Goal |
|---|---|
| EP-1 | Parity harness, lint, test scripts, audit gates |
| EP-2 | Backend core: model, data, services |
| EP-3 | API surface: controllers, error advice, health, CORS, logging |
| EP-4 | MCP server upgrade |
| EP-5 | React frontend |
| EP-6 | Images, CI, release |

## Sprints

| Sprint | Work | Exit criterion |
|---|---|---|
| S0 | Tag legacy; T-01, T-02 | Harness runs the baseline on the legacy tag; gates run in CI |
| S1 | Backend model, dto, data | Model and store tests pass; lock tests pass |
| S2 | Backend services | Service tests pass; `bookJob` race test passes |
| S3 | Controllers, error advice, health, logging, CORS; MCP in parallel | Harness shows no contract diff except human-approved ones |
| S4 | Frontend shell, services, models; parts screen | Parts scenarios pass |
| S5 | Calendar, job board, dashboard, how-it-works | Calendar and job-board scenarios pass |
| S6 | Images, CI release, final parity run | Full harness green; audit gates green |

## Milestones

M1 = S0 · M2 = S1–S2 · M3 = S3 · M4 = S4–S5 · M5 = S6.

## Stop conditions

- A parity diff nobody approved.
- A high or critical audit finding with no fix.
- Any log line containing a name from PII-01…03.
