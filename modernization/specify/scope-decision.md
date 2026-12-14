# Scope decision (Phase 3, Specify)

Subject: `backend/`, `frontend/`, `mcp-server/` at git tag `legacy-frozen-v1`. Inputs read: `modernization/scan/source-inventory-raw.md`, `modernization/analyse/code-graph-raw.md`, `modernization/analyse/dead-code-analysis.md`, `modernization/analyse/business-rules.md`, `modernization/analyse/context-map.md`, `modernization/scan/compliance-map.md`. Phase 2 was scored 97 by the domain validator, but the Phase 2 human gate is still `PENDING`; everything below rests on Phase 2 facts that a person has not yet signed. Step 0 result: `cite-check` on the Phase 2 documents reported 925 citations, 0 invalid, 4 NEEDS-EVIDENCE markers.

## Decision

**Scope: full.** Every capability reachable from an entry point and not on the dead-code exclusion list is converted, 1:1 in function and views. That is 14 catalogued features (see `functional-requirements.md`), covering all 39 entry points, with seven small exclusions (X1 to X7) left behind.

## Evidence

1. **Size is small and bounded.** The census counts 62 production files and 3263 production lines across the three parts (`modernization/scan/source-inventory-raw.md`, "Production source"). Java production is 26 files and 1496 lines, TypeScript production 23 files and 905 lines. A full conversion is not a large programme, so cost does not argue for a smaller scope.
2. **Nothing sizeable is dead.** The exclusion list holds seven entries and all are fragments: one getter (`mcp-server/src/budget.ts:30-32`), two setters (`backend/src/main/java/com/serviceforge/model/Technician.java:23-25`, `backend/src/main/java/com/serviceforge/model/Technician.java:31-33`), two unused constructors (`backend/src/main/java/com/serviceforge/model/Part.java:18-20`, `backend/src/main/java/com/serviceforge/model/PartReservation.java:27-29`), one unread field (`backend/src/main/java/com/serviceforge/controller/DispatchController.java:31`) and one dead property (`backend/src/main/resources/application.properties:4-5`). No module, route or screen is excluded. The dead-code analysis reports 171 of 263 graph nodes reachable and verified each of the 68 unreached nodes one by one (27 of 29 candidate rows reached in production, 36 of 39 false positives cleared). There is no module a "merge" could drop without losing a live capability.
3. **Coupling ties the parts together.** The graph has 9 HTTP edges from `frontend/src/app/services` to `com.serviceforge.controller`, and the MCP server calls the same routes over HTTP (`mcp-server/src/server.ts:58`, `mcp-server/src/server.ts:78`, `mcp-server/src/server.ts:95`, `mcp-server/src/server.ts:114`, `mcp-server/src/server.ts:140`, `mcp-server/src/server.ts:170`). Inside the backend, `com.serviceforge.service` has 25 DI edges into `com.serviceforge.data` and every service shares the one in-memory store (`backend/src/main/java/com/serviceforge/data/MockDataStore.java:25-28`). The parts-reservation rules read job status owned by the scheduling side (`backend/src/main/java/com/serviceforge/service/PartService.java:111-116`, `backend/src/main/java/com/serviceforge/service/PartService.java:330-331`). Converting only some of these would leave two stacks sharing one HTTP contract and one store.
4. **Live public capabilities have no in-subject caller.** Four routes (`POST /api/jobs/{jobId}/reservations`, `POST /api/reservations/{id}/release`, `GET /api/parts/low-stock`, `GET /api/technicians/{id}`) are kept by the "called from outside" check in the dead-code analysis. A merge that folded them away would remove behaviour an external caller may rely on.
5. **Compliance flows cross all three parts.** Free-text `customerName`, reservation `user` and `notes` travel from the screens and the API to the MCP output filter (`modernization/scan/compliance-map.md`; `mcp-server/src/sanitize.ts:19-47`). Dropping or splitting a part would break that chain.
6. **Delivery context (weighed, not decisive).** The planned target is Java 21 with a React frontend replacing Angular, and the MCP server kept with upgraded dependencies (`modernization/README.md`). This changes the language of the whole frontend (23 production TypeScript files) and raises the backend runtime, but it does not change which behaviour exists. It supports "full" only in that a partial conversion would leave Angular alive beside React. The decision above stands on items 1 to 5 without it.

## Alternatives rejected

| Alternative | What it would have cost |
|---|---|
| **Merge** (fold the legacy into a smaller target scope) | Loses live behaviour that Phase 2 proved reachable: the multi-part, idempotent job reservation (F-7), release by status change, low-stock query, single-technician lookup and the MCP guardrail gateway (F-11). It contradicts the fidelity mandate (replicate 1:1, drop nothing) because the exclusion list contains no module that could be merged away. |
| **Partial** (convert named modules, leave the rest) | Any cut line falls through a shared contract: the in-memory store is shared by all services, the Angular services call every controller, and the MCP tools call the parts and scheduling routes. A cut would leave a running legacy half with the same HTTP contract and the same store, and it would force a decision on where shared state lives. It saves little because the whole production base is 3263 lines. |

## Open assumptions

1. The Phase 2 human gate is `PENDING`. If a person amends Phase 2, this scope and the catalog must be re-checked.
2. Spring's own framework responses (missing required query parameter, non-numeric path id on routes that take a `Long`, bean-validation failure on `POST /api/jobs`) were not run; those bodies are `NEEDS-EVIDENCE` and are recorded as such in the catalog (see BR-5 in `modernization/analyse/business-rules.md`).
3. Test-only members (`PartService#reserve/3`, `Job#setStatus/1`, the single-argument `PartService` constructor) are test seams, not features. A "cancel or complete a job" capability does not exist in production code, so it is not catalogued.
4. The "How it works" page text, the technology badges in the header ("Java 17 · Spring Boot 3", "Angular 17") and the page content about the forward-engineering pipeline are legacy view content and are catalogued as such (F-12, F-13); whether to carry them unchanged into a Java 21 and React build is a design question, not a Phase 3 one.
5. No performance, availability or capacity figure exists in the source; none is asserted. Any such number is `NEEDS-EVIDENCE`.
6. No authentication or authorisation exists on any route (confirmed lead in `modernization/analyse/context-map.md`); it is therefore not a feature and must not be invented.

## Gate

Gate: PENDING
