# Complexity routing table (E2 Step 2)

Inputs: `modernization/target/module-scores-raw.md` (Step 0, `node scripts/re/module-scores.mjs`, 15 modules, the routing denominator), `modernization/target/target-architecture.md` section 4 (framework gap) and section 6 (NFR criticality), `modernization/analyse/dead-code-analysis.md` (exclusion list). Scores are 1 to 5, higher means harder or riskier. Class of every score: Confirmed fact for the four derived columns (script output), Target intention for framework gap and NFR criticality (planner judgement, reasons given per row).

Rule order applied to every module: (1) on the exclusion list, then Exclude or defer; (2) compliance 5, then Rewrite with compliance review; (3) otherwise the least disruptive mode the scores allow.

**Rule 1 result.** The exclusion list holds seven entries X1 to X7 and every one is a member (a getter, two setters, two constructors, a field, a property), not a module (`modernization/analyse/dead-code-analysis.md`, "Exclusion list"). No module is on it, so no module is routed to Exclude or defer. The seven members are removed inside their host modules by tasks T-11 and T-14 to T-17 (after the A-10 check).

**Override of a derived score (one).** `com.serviceforge.model` behavioural complexity: derived 4 (proxy 13.8, 2 branches, 237 lines), overridden to 2. Reason: the proxy is driven by line count of getters and setters, the module has two branches in total, and the only rule-bearing member is the `JobStatus` and `ReservationStatus` enums used elsewhere (`modernization/analyse/dead-code-analysis.md`, Group A). No other derived score is overridden. The override does not change the mode (compliance 5 forces the mode).

**Compliance score caveat (Confirmed fact, not overridden).** The compliance column is script-derived: 5 if any module file is in a PII pattern hit or cited by `modernization/scan/compliance-map.md`. It is therefore broad (10 of 15 modules score 5) and one module with a real PII flow, `frontend/src/app/parts-reservation` (reservation `user` display path, PII-03), scores 1 because that file is not cited. I did not override it: compliance is a derived dimension and the skill allows overriding only the behavioural proxy. See Known gaps in `modernization-plan.md`.

## Routing table

| Module | Coupling | Test coverage | Behavioural complexity | Compliance | Framework gap | NFR criticality | Total | Mode | Reasoning |
|---|---|---|---|---|---|---|---|---|---|
| `com.serviceforge` | 1 | 5 | 1 | 1 | 2 | 3 | 13 | Lift-and-shift | Start-up class and CORS bean, 27 lines, no branches, no PII file. Framework gap 2: Java 17 to 21 and a Spring Boot 3.x parent, same starters (section 4.1, `backend/pom.xml:24-38`). NFR 3: port 8080 (NFR-11) and the five-method CORS literal (NFR-31, ADR-009). The 0 percent test score is a name-match artefact; the baseline tests boot this context. Least disruptive mode: move it as is and change only the version lines. |
| `com.serviceforge.controller` | 4 | 2 | 5 | 5 | 2 | 4 | 22 | Rewrite with compliance review | Compliance 5 forces the mode (rule 2): four controllers handle `customerName`, `user`, `notes`. Framework gap 2: same Spring MVC annotations on a newer 3.x. NFR 4: error contract 400/404/409/503 (NFR-29), low-stock range (NFR-10), framework-produced bodies pinned by ADR-015. Complexity 5 confirmed: 27 branches. |
| `com.serviceforge.data` | 4 | 1 | 2 | 5 | 2 | 3 | 17 | Rewrite with compliance review | Compliance 5 forces the mode: `MockDataStore` holds the PII lists. Framework gap 2 (plain collections, `@PostConstruct` seed). NFR 3: all state in memory and re-seeded each start (NFR-24), volume unbounded (NFR-16). Fan-in 26 makes it a shared kernel, so it converts before services. |
| `com.serviceforge.dto` | 5 | 1 | 3 | 5 | 2 | 3 | 19 | Rewrite with compliance review | Compliance 5 forces the mode (`BookJobRequest`, `JobBoardRow`, `ReserveRequest` carry PII). Framework gap 2 (Jackson binding unchanged). NFR 3: `ApiError` single message shape (NFR-29) and the 100/500 character limits that the DTOs feed (NFR-07, NFR-08). Fan-in 78, so it converts with the model, before dependents. |
| `com.serviceforge.model` | 5 | 1 | 2 (override of 4) | 5 | 2 | 2 | 17 | Rewrite with compliance review | Compliance 5 forces the mode (`Job`, `PartReservation`, `Technician`). Complexity overridden to 2 (see above). Framework gap 2. NFR 2: only NFR-01 (45-minute buffer, pinned by `r28_featureOneModelsStatusBufferAndBookingResponseAreUnchanged`) touches it. Fan-in 102, the highest, so it is the first backend module converted. |
| `com.serviceforge.service` | 5 | 1 | 5 | 5 | 2 | 5 | 23 | Rewrite with compliance review | Compliance 5 forces the mode. Hardest backend module: coupling 5, complexity 5 (75 branches), `PartService` ledger lock and `requestId` idempotency (ADR-006, ADR-013). Framework gap 2 (no framework API change; the lock stays a monitor, not a virtual-thread design). NFR 5: NFR-01, 07 to 09, 25 to 28 all live here. Strictest parity proof (ADR-014); coverage 1 means 100 percent of files are referenced by baseline tests, which is the safety net. |
| `frontend/src/app` | 1 | 3 | 2 | 1 | 5 | 2 | 14 | Rewrite | Not compliance-sensitive (rule 2 does not apply), no branches, 51 lines. Framework gap 5: Angular `AppModule` and router replaced by Vite, React and a hash router (section 4.2, ADR-003, AC-12.5). Scores are low enough to allow a transform, but no Angular-to-React transform tool maps module bootstrap and routing, so Rewrite is the least disruptive mode that works. NFR 2: no less accessible than the legacy (NFR-21). |
| `frontend/src/app/dashboard` | 3 | 5 | 1 | 1 | 4 | 1 | 15 | Automated transform | 8-line template holding two child selectors, no logic. Framework gap 4: Angular template syntax to JSX. The scores allow a mechanical transform plus review; a rewrite is not needed. NFR 1: no budget applies (section 6 has no dashboard row beyond NFR-21). Test coverage 5 is 0 percent name-match; the new component test (T-27) closes it. |
| `frontend/src/app/how-it-works` | 1 | 5 | 2 | 1 | 4 | 2 | 15 | Automated transform | Static guide: fixed text, SVG drawings, five screenshots, one `cellFill` branch (AC-13.5). Framework gap 4: template to JSX; assets are copied unchanged. Mechanical conversion with a text diff against the legacy page is the least disruptive path. NFR 2: NFR-21 accessibility no worse. The three SVG card-number false positives are carried unchanged (SEC-9). Line count excludes the 160-line HTML template, so effort is understated by the proxy. |
| `frontend/src/app/job-board` | 1 | 1 | 4 | 5 | 5 | 3 | 19 | Rewrite with compliance review | Compliance 5 forces the mode (`customerName` shown). Complexity 4 confirmed: 18 branches for load states, response-shape check and in-flight cancellation (AC-4.6, AC-4.7). Framework gap 5: RxJS switchMap to an aborted fetch (NFR-32). NFR 3: NFR-32 and NFR-21 labelled controls. It has a Karma spec in the legacy (not in the baseline), so coverage 1 is real on the legacy side only. |
| `frontend/src/app/models` | 1 | 1 | 1 | 5 | 2 | 1 | 11 | Rewrite with compliance review | Compliance 5 forces the mode (`job.model.ts`, `job-board.model.ts` carry `customerName`). Four files of TypeScript interfaces that carry over almost verbatim, so framework gap 2. NFR 1: types only. The mode is forced by rule, the effort is small: copy, then review the PII-bearing types. |
| `frontend/src/app/parts-reservation` | 3 | 5 | 4 | 1 | 5 | 3 | 21 | Rewrite | Compliance 1 (see caveat), so rule 2 does not apply. Highest-risk screen: complexity 4, zero test references, hold/confirm/release flows with the "Confirmed" text after rejection (AC-8.3, ADR-012). Framework gap 5: template-driven forms to React state. No mechanical transform fits form handling; Rewrite is the least disruptive option. NFR 3: NFR-21 and the AC-8.3 text pinned by ADR-012. |
| `frontend/src/app/services` | 4 | 4 | 3 | 5 | 4 | 2 | 22 | Rewrite with compliance review | Compliance 5 forces the mode (`parts.service.ts`, `technician.service.ts`). Framework gap 4: Angular `HttpClient` and observables become one `ApiClient` over fetch (section 4.2). NFR 2: no new timeout and no new retry (NFR-17). This module is the facade every screen depends on, so it converts before the screens. |
| `frontend/src/app/technician-calendar` | 3 | 5 | 3 | 5 | 5 | 2 | 23 | Rewrite with compliance review | Compliance 5 forces the mode (booking input of `customerName`, PII-01). Highest frontend total. Framework gap 5: form binding, sorting and technician auto-select to React (AC-1.4, AC-1.5). NFR 2: NFR-21. AC-1.8 (no error handling on load) is replicated. Zero test references today, so the new component tests are the proof. |
| `mcp-server/src` | 1 | 1 | 5 | 5 | 2 | 5 | 19 | Rewrite with compliance review | Compliance 5 forces the mode (`budget.ts` is cited by the compliance map). Complexity 5 confirmed: 40 branches. Framework gap 2: same TypeScript, SDK and zod move to current versions, Node `node --test` unchanged (section 4.3, ADR-004). NFR 5: NFR-02 to NFR-06 and NFR-30 are equality budgets. The mode is rule-forced; the work is an in-place dependency upgrade with a compliance review and the 36 ported tests as proof, not a rewrite of the logic. |

Mode distribution: Rewrite with compliance review 10, Rewrite 2, Automated transform 2, Lift-and-shift 1, Strangler 0, Exclude or defer 0. Total 15. Strangler is not used: no module is both compliance-free and converted behind a runtime facade (the one facade, `ApiClient`, sits in a compliance-5 module), and the architecture keeps three containers cut at the HTTP contract (ADR-001), so there is no old and new running side by side in one process.

## Feature to module map

Source: `modernization/specify/functional-requirements.md` (14 features); component names from `modernization/target/target-architecture.md` section 9(a).

| Feature | Module(s) |
|---|---|
| F-1 | `com.serviceforge.controller`, `com.serviceforge.data`, `com.serviceforge.model`, `frontend/src/app/technician-calendar`, `frontend/src/app/services`, `frontend/src/app/models` |
| F-2 | `com.serviceforge.controller`, `com.serviceforge.service`, `com.serviceforge.dto`, `com.serviceforge.model`, `frontend/src/app/technician-calendar`, `frontend/src/app/services` |
| F-3 | `com.serviceforge.controller`, `com.serviceforge.service`, `mcp-server/src` |
| F-4 | `com.serviceforge.controller`, `com.serviceforge.service`, `com.serviceforge.dto`, `frontend/src/app/job-board`, `frontend/src/app/services`, `frontend/src/app/models`, `mcp-server/src` |
| F-5 | `com.serviceforge.controller`, `com.serviceforge.service`, `frontend/src/app/parts-reservation`, `frontend/src/app/services`, `mcp-server/src` |
| F-6 | `com.serviceforge.controller`, `com.serviceforge.service`, `com.serviceforge.dto`, `frontend/src/app/parts-reservation`, `frontend/src/app/services`, `mcp-server/src` |
| F-7 | `com.serviceforge.controller`, `com.serviceforge.service`, `com.serviceforge.dto` |
| F-8 | `com.serviceforge.controller`, `com.serviceforge.service`, `frontend/src/app/parts-reservation`, `frontend/src/app/services` |
| F-9 | `com.serviceforge.controller`, `com.serviceforge.service`, `frontend/src/app/parts-reservation`, `frontend/src/app/services`, `mcp-server/src` |
| F-10 | `com.serviceforge.controller`, `com.serviceforge.service`, `frontend/src/app/parts-reservation`, `frontend/src/app/services`, `mcp-server/src` |
| F-11 | `mcp-server/src` |
| F-12 | `frontend/src/app`, `frontend/src/app/dashboard` |
| F-13 | `frontend/src/app/how-it-works` |
| F-14 | `com.serviceforge`, `com.serviceforge.data` |

Every one of the 15 modules appears in at least one feature row. Cross-check: `com.serviceforge.model` (F-1, F-2), `com.serviceforge.dto` (F-2, F-4, F-6, F-7), `frontend/src/app/models` (F-1, F-4), `frontend/src/app` and `frontend/src/app/dashboard` (F-12).

## Conversion order

Principle: shared and core modules first, then dependents, then low-risk transforms last within each container; the safety net (parity harness, ported baselines) and the facade (`ApiClient`) before any dependent. The three containers can proceed in parallel once the harness exists because they are coupled only through the HTTP contract.

| Step | Modules | Why here |
|---|---|---|
| 0 | none (decisions T-01 to T-07, harness T-08 to T-12) | A conversion without the replayable legacy capture cannot prove 1:1; human decisions that change the work (ADR-007, 008, 011, 012) are asked first. |
| 1 | `com.serviceforge`, `com.serviceforge.model`, `com.serviceforge.dto` | Build line (Java 21, Boot 3.x) and the highest fan-in types (model 102, dto 78); everything else depends on them. |
| 2 | `com.serviceforge.data` | Shared kernel `MockDataStore`, fan-in 26, injected by all three services. |
| 3 | `com.serviceforge.service` | Hardest backend module; needs steps 1 and 2; the 127 JUnit baseline tests exercise it. |
| 4 | `com.serviceforge.controller` | Facade of the route table; converts after the services it calls and is the point where framework-produced bodies are pinned (ADR-015). |
| 5 (parallel from step 0) | `mcp-server/src` | Independent of the Java build; needs only the harness. Upgraded in place so the 36 tests stay valid. |
| 6 | `frontend/src/app` (build tooling and routing only), `frontend/src/app/models`, `frontend/src/app/services` | The `ApiClient` facade and types precede every screen. |
| 7 | `frontend/src/app/dashboard`, `frontend/src/app/how-it-works` | Low-risk automated transforms, no backend dependency in how-it-works. |
| 8 | `frontend/src/app/technician-calendar`, `frontend/src/app/job-board`, `frontend/src/app/parts-reservation` | Screens, in rising risk order; parts-reservation last because ADR-012 may still be open. |

Facade rule: there is no Strangler module, so no feature flags are planned; the facades are `ApiClient` (step 6) and the Parity Harness (step 0).

If one module slips a sprint:
- `com.serviceforge.service` or `com.serviceforge.data` slips: `controller` and everything that needs the live backend (frontend screens' end-to-end checks, T-36) slip with it. Mitigation: frontend and MCP work continue against the legacy backend built from tag `legacy-frozen-v1`, because the HTTP contract is identical.
- `mcp-server/src` slips: nothing else is blocked; only the final E2E check T-36 and the SEC-2 scan wait.
- `frontend/src/app/services` slips: all three screens slip. Mitigation: it is the smallest of the frontend facades (82 lines), scheduled first in its sprint.
- `frontend/src/app/parts-reservation` slips: F-5, F-6, F-8, F-9, F-10 screens are incomplete; the backend and MCP remain shippable for those features.
- The decisions T-01 to T-04 slip: the default in each ADR is replicate; the affected task (T-12 and T-16 for ADR-007, T-23 for ADR-011, T-31 for ADR-012) is the one that waits, not the module.
