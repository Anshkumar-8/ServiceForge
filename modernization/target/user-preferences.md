# User preferences (binding constraints)

Status: draft. Source: `AGENTS.md`, `CLAUDE.md`, and the user's request for a PR-style modernization package. They bind the design.

| ID | Constraint | Source |
|---|---|---|
| UP-01 | Target stack is Java 21 + Spring Boot 3.x (backend), React + TypeScript + Vite (frontend), Node 22 + TypeScript (MCP server). | user request (mirrors the reference PR) |
| UP-02 | Function and the REST contract (paths, status codes, error body) stay unchanged unless an ADR and a human decision say otherwise. | modernization goal |
| UP-03 | In-memory data only. No database without a recorded decision. | `AGENTS.md` "Coding conventions" |
| UP-04 | Backend stays package-by-layer, constructor injection, `ResponseEntity<T>`, `ApiError` bodies. | `AGENTS.md` |
| UP-05 | Frontend keeps HTTP calls in `services/`; components render and delegate. | `AGENTS.md` |
| UP-06 | Phase 1 (this PR) is documents only. No application code changes. | user request |
| UP-07 | Work goes through the pipeline in `pipeline/orchestration.md` when Phase 2 starts. | `AGENTS.md` "The one rule" |
| UP-08 | No self-approval of gates; a person approves. | `modernization/README.md` |

## Conflicts

| ID | Conflict | Resolution |
|---|---|---|
| C-1 | UP-02 (contract frozen) vs. legacy `POST /api/jobs` `@Valid` failures returning Spring's default body instead of `ApiError`. | Surfaced. See `target-architecture.md` §8. Default: keep legacy shape until a human decides. |
| C-2 | UP-02 vs. unsynchronized `bookJob` (double-booking race). | Surfaced. Default: fix the race (no contract change; only removes a defect). Needs human sign-off. |
| C-3 | UP-02 vs. two release styles (`DELETE` removes the row, `POST …/release` sets RELEASED). | Keep both. Surfaced for a later decision. |
| C-4 | UP-03 vs. the NFR gap of no persistence/RPO. | UP-03 wins. Recorded in ADR-006. |
| C-5 | UP-01 (React rewrite) vs. UP-02 (behaviour unchanged): the Angular screens must be reproduced exactly. | Screens are reproduced by behaviour scenarios, not by pixel match. ADR-004. |
| C-6 | UP-02 (frozen MCP tool contracts) vs. the `zod` 3→4 upgrade needed for the dependency finding. | Upgrade, then prove tool schemas unchanged with the MCP tests. ADR-010. |
