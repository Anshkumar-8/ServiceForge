# Migration to Java 21 and React: decisions (T-01 to T-07)

Source of the design: `modernization/target/` (E2). Frozen legacy: git tag `legacy-frozen-v1`.
Recorded 2026-12-14 on branch `migration/java21-react`. These are the owner's decisions, recorded here by the agent; no gate file has been signed.

## Human decisions (T-01 to T-06), as given by the owner in the start prompt

| Task | ADR | Decision |
|---|---|---|
| T-01 | ADR-007 unsynchronised job booking | Replicate the legacy behaviour (no new locking). |
| T-02 | ADR-008 authentication on the six write routes | None. Replicate. Adding authentication is out of scope. |
| T-03 | ADR-011 MCP tool text naming a `technicianId` field the rows lack | Fix the tool text only. Job row shape unchanged. The exact new wording is shown to the owner before it is committed (T-23). |
| T-04 | ADR-012 "Confirmed" text after a critic rejection | Replicate. |
| T-05 | Gate signatures and `gates/locks.json` | Not done. Gate files stay `PENDING`; only a person signs. |
| T-06 | ADR-018 / C-3 stack labels in UI text | Update "Java 17" and "Angular 17" to the new stack names. Nothing else in the text changes. |

## No database (ADR-005)

The system stays mock and in-memory, seeded at start-up. No database dependency is introduced. This is the explicit decision `AGENTS.md` requires before any such change; here the decision is to keep the in-memory store.

## Pinned versions (T-07, closes assumptions A-5 to A-8; T-AC-2)

Rule: the highest stable release that is at least 14 days old on 2026-12-14, by semver within the line the project already uses. Looked up in the Maven Central and npm registries on that date, not from memory.

| Component | Pin | Released | Where it is pinned (task) |
|---|---|---|---|
| Java | 21 (installed JDK 21.0.13) | n/a | `backend/pom.xml` `java.version` (T-13) |
| Spring Boot parent | 3.5.16 (newest 3.x) | 2026-06-25 | `backend/pom.xml` parent (T-13) |
| React, react-dom | 19.3.1 | 2026-10-14 | `frontend/package.json` + lock (T-25) |
| Vite | 8.4.0 | 2026-11-26 | same |
| @vitejs/plugin-react | 6.3.0 | 2026-11-09 | same |
| Vitest | 5.1.2 | 2026-11-25 | same |
| @testing-library/react | 16.3.3 | 2026-08-27 | same |
| @testing-library/jest-dom | 8.0.0 | 2026-11-19 | same |
| jsdom | 31.0.1 | 2026-11-13 | same |
| TypeScript | 7.0.2 | 2026-07-08 | frontend (T-25) and `mcp-server` (T-21) |
| ESLint | 10.16.0 | 2026-11-27 | frontend (T-33) and `mcp-server` (T-24) |
| @types/react, @types/react-dom | 19.3.3 and 19.3.0 | 2026-11-25, 2026-09-09 | frontend |
| react-router-dom | 7.18.7 | 2026-11-24 | frontend (hash routing, T-25) |
| @modelcontextprotocol/sdk | 1.32.2 (unchanged: already the newest) | 2026-10-23 | `mcp-server/package.json` (T-21) |
| zod | 4.6.7 (the SDK accepts `^3.25 \|\| ^4`) | 2026-10-12 | `mcp-server/package.json` (T-21) |
| @types/node | 26.6.11 | 2026-11-26 | `mcp-server` (T-21) |
| Node | Develop and test on the installed 24.22.1. Runtime floor `>=22.12` (required by Vite 8 and Vitest 5). The current Node LTS line is 26 and is not installed here. | n/a | `engines` fields |

Known risks, to be settled by building and testing, not assumed:
- **TypeScript 7** is a large jump from the legacy 5.x line. If a tool or the build breaks, fall back to the newest TypeScript that works and record it here.
- **zod 4** may change the tool-schema rejection text the MCP server returns (AC-3.4). T-22 captures and compares it. A difference is reported to the owner, not absorbed.
- **Spring Boot 3.5.x** is the last 3.x line; its open-source support window should be checked before release.

Lint rule sets (assumption A-6) are chosen in the tasks that add them (T-24, T-33, T-35).

## Backend phase deviations (recorded after review, 2026-12-14)

- **X6 `DispatchController.dataStore`:** the field is removed (it is injected and never read). The four-argument constructor, including the `MockDataStore` parameter, stays because five baseline test classes (including `standaloneSetup` tests) construct the controller with that shape and the baseline may not change. This follows `lld-specs/com-serviceforge-controller.md:39` and is a deviation from T-15's "X6 not carried".
- **X2, X3 `Technician#setName` and `#setRegion`:** removed after a search showed no caller; `name` and `region` are now `final`. JSON output is unchanged (Jackson uses the getters). The owner is asked to confirm this is not a breach of the "Feature 1 contract" in checklist item CMP-4.4.
- **X1 `CallBudget#callsUsed`:** lives in `mcp-server/` and is handled in the MCP phase (T-11 scope), not in the backend phase.

## MCP server phase (T-11 X1, T-21, T-22, T-23, T-24), recorded 2026-12-14

- **Pins installed, none changed from the table above:** @modelcontextprotocol/sdk 1.32.2, zod 4.6.7, typescript 7.0.2, @types/node 26.6.11, eslint 10.16.0 (exact, no caret). `engines.node` is `>=22.12`. No fallback was needed; TypeScript 7 and zod 4 both build and pass the 36 baseline tests with no source or test change.
- **One config change forced by TypeScript 7:** `mcp-server/tsconfig.json` now sets `"types": ["node"]`. TypeScript 7 no longer includes `@types/*` automatically, so without it `node:test` and `process` were not found. Behaviour is unchanged.
- **X1 `CallBudget#callsUsed`:** removed. No file in `mcp-server/src`, tests included, referenced it.
- **T-22 result (A-13 is NOT closed as "identical"):** the schema-rejection text differs. 37 cases over six tools: 9 identical, 28 different. zod 4 words its messages differently, for example `Required at technicianId` becomes `Invalid input: expected number, received undefined at technicianId`, and `Number must be greater than 0` becomes `Too small: expected number to be >0`. The custom message for `start` ("use ISO local date-time, ...") is identical. Unknown arguments are silently stripped in both versions (no rejection). The error framing (`MCP error -32602: Input validation error: Invalid arguments for tool X: ...`) is the same. Nothing was normalised or allow-listed. Evidence: `mcp-server/captures/`. The owner decides whether the new wording is accepted.
- **T-23:** proposal only, nothing committed. The `get_technician_availability` description is unchanged (still says "Get technician ids from the job list (technicianId field)").
- **T-24 lint deviation:** typescript-eslint 8.76.0 (latest) throws "does not support TS 7.0" at load (it supports TypeScript below 6.1; support for 7.x is tracked upstream). Nearest working setup: ESLint 10.16.0 flat config with `@eslint/js` recommended, run on the JavaScript tsc emits (`npm run lint` = build then `eslint dist`). Type-level checking stays with `tsc --strict`. Revisit when typescript-eslint supports TypeScript 7.
- **T-24 audit:** `npm audit --audit-level=high` ran against the registry on 2026-12-14: 0 info, 0 low, 0 moderate, 0 high, 0 critical (total 0). It is not wired into `npm test`; run it as its own command.

## Frontend phase (T-04, T-06, T-25 to T-33), recorded 2026-12-14 on branch `migration/frontend-react`

- **Pins installed, none changed:** react and react-dom 19.3.1, vite 8.4.0, @vitejs/plugin-react 6.3.0, vitest 5.1.2, @testing-library/react 16.3.3, @testing-library/jest-dom 8.0.0, jsdom 31.0.1, typescript 7.0.2, eslint 10.16.0, @types/react 19.3.3, @types/react-dom 19.3.0, react-router-dom 7.18.7, all exact (no caret). `engines.node` is `>=22.12`. No fallback was needed: TypeScript 7 (strict) builds the app and the tests, Vite 8 builds, Vitest 5 runs.
- **Three extra exact pins not in the T-07 table:** `@testing-library/dom` 10.4.2 (a required peer of @testing-library/react 16.3.3; npm had installed it implicitly), `@eslint/js` 10.0.1 and `globals` 17.15.0 (the same two the MCP phase used for the lint config).
- **T-04 ADR-012: replicate.** After any 200 from confirm the screen says "Confirmed reservation {id} ({quantity} x {sku})." even when the answer status is `REJECTED`. A test pins it.
- **T-06 ADR-018: only the stack names changed.** "Java 17 · Spring Boot 3" to "Java 21 · Spring Boot 3", "Angular 17" to "React" (header badges), and in the guide "Angular 17 UI" to "React UI" and "Java 17 · port 8080" to "Java 21 · port 8080". A test compares the rendered guide text with the frozen legacy template and finds only these two differences. The five screenshots still show the Angular build (C-3, stale until a person retakes them).
- **TypeScript 7 config:** `types: ["vite/client"]` is explicit (TS 7 no longer includes `@types/*` automatically, same as in mcp-server). `tsc --noEmit --strict` is the type check and runs in `npm run build`.
- **Lint (T-33) deviation:** typescript-eslint does not load under TypeScript 7, so `npm run lint` emits the JavaScript with `tsc -p tsconfig.lint.json` into `.lint-out` (git-ignored) and runs ESLint 10.16.0 `js.configs.recommended` plus a `no-restricted-syntax` rule banning the name `dangerouslySetInnerHTML` on it. A temporary file using the attribute made lint fail (checked once, then removed). No React-specific or TypeScript-aware rules run. Revisit when typescript-eslint supports TypeScript 7.
- **Audit (T-33):** `npm --prefix frontend audit --audit-level=high` on 2026-12-14: 0 info, 0 low, 0 moderate, 0 high, 0 critical (total 0), exit 0. `npm run check` runs lint then audit; neither is part of `npm test`.
- **Dev server:** `vite.config.ts` pins port 4200 with `strictPort: true`. It was never started in this phase (the owner's legacy app holds 4200 and 8080). Manual checks used `vite preview --port 4300` on the build output only.
- **Layout choices that differ from the LLD names:** React files live in the legacy folders (`src/app/<area>/<Name>.tsx`) and the four legacy model files and their shapes are kept as they were (`src/app/models/*.model.ts`), not renamed to `src/models/*.ts`. `ApiClient` is `src/app/services/ApiClient.ts`.
