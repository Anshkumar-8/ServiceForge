# Time log and AI-use log — Feature 2 (C1 homework)

## Actual vs estimated
The homework estimates about 60 minutes for planning, building and wiring, assuming the full Feature 2 code already existed. It did not (the repo held a trimmed build), so the work included a rebuild. Times below are wall-clock from commit timestamps and agent run durations; they are not a stopwatch.

| Task | Estimated | Actual | Notes |
|---|---|---|---|
| Spec vs code comparison (not in the homework) | - | about 20 min | Found the trimmed build, the missing files and the R14 defect |
| Kata 1 prerequisite (optimization report, injection rule, agent and CLAUDE.md edits) | - | about 20 min | The homework treated this as already done; it was not |
| Rebuild full Feature 2 (developer agent) | - | about 7 min agent run plus review | Additive; existing 26 tests unchanged |
| Part A: test plan | ~15 min | included in the tester run | 35 ACs, 12 edge cases, 4 cross-checks |
| Part B: tests, run, sabotage, coverage | ~35 min | about 13 min agent run plus my own verification | 63 new tests; sabotage A-D |
| Wiring and live smoke test | ~10 min | about 15 min | Hook, script, live backend and MCP check |
| **Total** | **~60 min** | **well over, mostly the rebuild** | The estimate missed the rebuild |

**Where the estimate missed:** it assumed the code under test existed. The biggest cost was restoring Feature 2, then checking each agent's claims independently.

## What was verified by me, not just reported
- Developer commit `897557c`: `mvn test` 27 green; existing tests, MCP server, frontend and Feature 1 files untouched; no 45 / buffer reference in reservation code.
- Tester commit `bb7add5`: independent `mvn test` = 90 tests, 0 failures; `git diff 897557c -- backend/src/main` empty; every AC R1-R35 present in `ac-coverage.md`; R19 uses 10 distinct jobs over 20 rounds.
- Own sabotage: disabled the sku-route duplicate check; 3 tests failed (`r35_...`, two `r14_...`); file restored, diff 0.
- Hook: exits 0 for an unrelated file, 0 when green, 2 with the failing test names when a rule is broken.
- Live smoke test on a throwaway backend (port 8083): old sku route contract, R14 409, job route, injection notes ignored, confirm, status release, Feature 3 DELETE semantics, malformed JSON 400, and the real MCP server's five tools.

## Not verified
- R30 (Angular screen) was not run; manual steps are in `test-plan.md`.
- The correctness scan for `45` / `BUFFER` / `TRAVEL` was not sabotage-tested.
- Feature 1's overlap bug is out of scope and still not ruled out (a wrongly accepted overlapping job still gets parts reserved).

## AI-use log
| # | Prompt (short) | Returned | What I changed or rejected |
|---|---|---|---|
| 1 | Compare spec R1-R35 with the real code | 19 testable, 12 not built, 1 defect (R14), 1 contradicted (R25) | Chose to rebuild the full feature instead of testing only what existed |
| 2 | Developer agent: rebuild Feature 2 additively | Commit `897557c`, 27 tests green | Kept Feature 3's DELETE; added status release as a separate route; kept "available" wording on the sku route |
| 3 | Draft Kata 1 report | 3 applied, 3 rejected | Corrected O3 after measuring: other files only mention the pipeline once, so the claimed saving was overstated |
| 4 | Tester agent: plan, tests, run, sabotage | Commit `bb7add5`, 90 tests green | Re-ran the suite, repeated one sabotage, checked R19 and coverage myself |
| 5 | Hook script | Runs the suite on reservation edits | Added the failing case after seeing only the pass cases first; tightened the output filter |

(Add your own: what you accepted, rejected or changed, in your words.)
