# Review report: Feature 2 (Parts Stock Reservation), run 3 (final)

- **Story:** `pipeline/features/feature-2-parts-reservation.md` (R1-R35 used as AC ids; the spec stands in for the Jira story, there is no Jira in this repo)
- **Base:** `day7-guardrails` (ff0dbfa). **Head:** `day9-review-layer` working tree on top of 4537733
- **Date:** 2026-12-03. **Reviewer:** `.claude/agents/review-agent.md` (read-only, invoked explicitly)
- **Checklist:** `.claude/rules/review-checklist-rule.md`. **Secrets evidence:** `.claude/hook-logs/secrets-scan.log` (local, git-ignored; read, not re-run)
- **Earlier runs:** run 1 and run 2 were both **No-Ship**. See `feature-2-review-history.md`. This run follows the fixes for their findings.

## 1. Jira AC verification
| ID | Verdict | Evidence | Note |
|---|---|---|---|
| AC-1.1 | Pass | Every R1-R35 id has a production code path, e.g. R2-R6 `PartService.reserveForJob` `:146-200`; R14 `:169-174`; R19 single lock `:149`; R20-R23 `confirm` `:207-230`; R24-R25 `releaseHold` `:233-241`; R26 `:191`, `:273`; R29 `ReservationController.java:47-69` and `DispatchController.java:96-99`; R30 `parts-reservation.component.*` (manual) | R30 is UI only |
| AC-1.2 | Pass | Each stock-change AC asserts stock or body, not only status: R2 `ApiTest:206`, R4 `:229`, R19 `:423` (20 rounds), R24-R25 `:511-531`, R26 `:536` plus bypass `:849`, R29 `:284`, `:593` | R30 has no automated test |
| AC-1.3 | Pass | `availableOf` `PartService.java:305-314` counts only HELD/CONFIRMED (`ReservationStatus.java:8-10`), skips cancelled jobs `:309-310` | R24, R21, R27 side effects are real |
| AC-1.4 | **Needs Human Decision** | Spec R30 row now says "STALE, re-check needed" | No recorded human click-through of the screen that now has a Confirm button. `ng build` compiling is not a click-through |
| AC-1.5 | **Needs Human Decision** | Spec "Test results" table names `ReservationApiTest`, `ReservationServiceTest` and "90 run"; the real classes are `Feature2Reservation*Test` | "on hand" vs "available" is in D4; the Artifacts list is in D15; the stale results table is in neither |

## 2. Quality audit
| ID | Verdict | Evidence | Note |
|---|---|---|---|
| QA-2.1 | Pass | `@Autowired` only on a constructor `PartService.java:48-56`; constructor injection in both controllers and the critic | |
| QA-2.2 | Pass | `ReservationController.java:31-45` and `DispatchController.java:80-93` only delegate and map exceptions | |
| QA-2.3 | **Needs Human Decision** | New endpoints trace to R2, R20, R24. Not traceable to an AC or D#: `secrets-scan-hook.mjs`, `review-agent.md`, `review-checklist-rule.md`, the `PreToolUse` block, `pipeline/feature2/*` process files, `.gitignore` | They trace to `orchestration.md` step 4, not to an AC |
| QA-2.4 | Pass | No `TODO`, `System.out`, `printStackTrace` in `backend/src`, `frontend/src/app`; imports checked in the main classes | Not every DTO/model import was checked |
| QA-2.5 | Pass | Every access to `reservations`, `remembered`, `nextReservationId` is inside `synchronized (lock)` (`:60 :66 :88 :113 :127 :149 :208 :234`) | Critic runs inside the lock (`:217`) |

## 3. Security review
| ID | Verdict | Evidence | Note |
|---|---|---|---|
| SEC-3.1 | Pass | Log has a `CLEAN baseline <file>` line for every changed file; the `BLOCKED` lines are for hook demo paths (`leak.txt`, `a.java`, `k.pem`, `docs/reviews/planted-secret-demo.txt`, one unparseable input), none in the diff | Log is local only; some `CLEAN` lines predate later edits |
| SEC-3.2 | Pass | No query, shell or path built from request input; sku/ids used for in-memory lookup only (`PartService.java:299-303`) | |
| SEC-3.3 | **Needs Human Decision** | `DispatchController.java:83-84`: `((Number) body.get("jobId")).longValue()` / `.intValue()` run before validation at `PartService.java:82-87` | `quantity: 4294967297` reads as 1; `jobId: 1.9` reads as 1. Pre-existing from Feature 3, not new in this diff. Job route is fully validated |
| SEC-3.4 | Pass | All error bodies are `ApiError` (`ReservationController.java:53-68`, `DispatchController.java:58-107`); sku-route bad body now covered (`r29_skuRoute...`) | 404/409 handlers pass through `e.getMessage()`, safe only while every thrower is authored code |
| SEC-3.5 | Pass | `getNotes()` in `service/` only at `PartService.java:191` (store), `:197` (echo), `:273` (length check); `xcheck_correctness_criticSourceNeverReadsNotes` | |
| SEC-3.6 | Pass | `mcp-server/src/confirm.ts:13-14`, `scope.ts` default `read`, `confirm.test.ts:58-72` | MCP server not in this diff; corroboration only |
| SEC-3.7 | Pass | No credential in `backend/src`, `frontend/src`, `pipeline/feature2`, `.claude/settings.json` | |

## 4. Compliance
| ID | Verdict | Evidence | Note |
|---|---|---|---|
| CMP-4.1 | Pass | No `45` or `TRAVEL_BUFFER` in reservation classes; `xcheck_correctness_reservationSourcesNeverReferenceTheFeatureOneBuffer` | `DispatchController.java:55` is the existing availability endpoint |
| CMP-4.2 | Pass | `xcheck_bypass_sameOutcomeWithAndWithoutInjectionNotes...` (7 scenarios) and the critic path | |
| CMP-4.3 | Pass | `pom.xml` unchanged; all errors `ApiError` | |
| CMP-4.4 | Pass | Diff of `Job`, `JobStatus`, `BookJobRequest`, `TechnicianAvailabilityService`, `JobController` is empty | |

## 5. Design alignment
| ID | Verdict | Evidence | Note |
|---|---|---|---|
| DES-5.1 | Pass | D3 `PartService.java:305-314`; D6 replay before lookups `:150-157`; D8 order `:158-186` | |
| DES-5.2 | Pass | No stock deduction, partial release, expiry or restock in the diff | |
| DES-5.3 | Pass | No new Java package | |
| DES-5.4 | Pass | `PartService.release(Long)` `:112-123` still removes the row | |

## Seeded failure conditions
None of the six fired on this run. They did fire earlier: run 1 and run 2 returned No-Ship on real findings (see history). The hook blocked a planted fake key on the live `Write` tool.

## Findings (no Fails; four need a human)
1. **AC-1.4 / R30:** repeat reserve, confirm, release and the "Part unavailable" check in the UI, then record the date at the spec's R30 row. Owner: repo owner.
2. **AC-1.5:** mark the spec's Test results table as historical or refresh it from the real run (92 tests). Owner: repo owner.
3. **QA-2.3:** rule that pipeline and review-layer files are covered by `orchestration.md` step 4, or record a D# for them. Owner: repo owner.
4. **SEC-3.3:** reject non-integral or out-of-range `jobId` / `quantity` on the sku route with a 400 `ApiError`, or accept the gap explicitly. Pre-existing. Owner: maintainer.

**Recommendation: Ship only after the repo owner resolves the four items above.**
- **Does it work:** no Fail on any checklist item. Stock, idempotency, critic, release and the single lock match the spec. Test results are a tester matter and were not relied on.
- **Should it ship this way:** the open points are evidence and governance gaps (a missing human UI check, a stale table, untraced infrastructure files) plus one pre-existing coercion edge.
- **Not verified:** the reviewer did not run the build or tests; it could not confirm that no file was edited after its last `CLEAN` scan.
