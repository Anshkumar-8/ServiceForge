# AC coverage check (E2 Step 3)

Command: `node scripts/re/e2-checks.mjs stories` (run after all files were written). The check is non-blocking by design. Its coverage test is a count of AC ids that appear in a scenario file; it cannot tell a runnable assertion from a recorded search. This document therefore reports both numbers and lists every id that has no runnable assertion.

## Coverage

Output of the check, verbatim:

```
e2-checks stories: ok
  note: stories: 118 E1 AC ids used, 14 target-only (T-AC-) ids
  note: AC coverage: 118/118 (100%) covered by 17 scenario file(s); non-blocking
  note: lld: 15/15 routed modules have a low-level design
```

Counts, by this document's own reading of the scenario files:

| Measure | Count | Note |
|---|---|---|
| E1 acceptance criteria | 118 | `specify/functional-requirements.md` |
| Fabricated AC ids in `feature-stories.md` | 0 | the check passes; 14 `T-AC-` ids are defined in the stories file (T-AC-1 to T-AC-12 from the backlog, T-AC-13 and T-AC-14 new) |
| ACs named in a scenario file (the check's measure) | 118 | 100 percent |
| ACs pinned by a locked baseline test (anchored in a scenario) | 57 | `gap-scenarios.md` header; each is anchored by `#n` rows in the scenario files |
| ACs with a new target test and a runnable assertion | 43 | the 61 gap ACs minus the 18 below |
| ACs with no runnable assertion today (listed below) | 18 | 16 wholly NEEDS-EVIDENCE plus AC-3.3 and AC-3.4 (partly) |
| Scenario files | 17 | one per capability, none combined |
| Low-level designs | 15 of 15 | one per routed module |
| Stories | 25 | S-01 to S-25; 38 of 38 tasks appear |

## Uncovered acceptance criteria

No AC id is absent from the scenario files. The ids below are named in a scenario but **cannot be proved by an executable assertion** as of today. They are listed by id so the gap is not summarised away. Reasons use the E1 classification in `gap-scenarios.md`.

### Wholly NEEDS-EVIDENCE (16): the AC records an absence, or the outcome cannot be asserted

| AC | Scenario | Reason | What closes it |
|---|---|---|---|
| AC-1.3 | TR-03, EC-01 | response of the framework for a non-numeric technician id is not in the subject | T-09 captures it from the legacy; T-18 and T-20 pin and diff it (ADR-015) |
| AC-2.2 | BJ-02, EC-02 | body of a failed bean validation on `POST /api/jobs` is framework-produced | T-09 capture; T-18, T-20 |
| AC-2.10 | BJ-09, BJ-IF-REPLICATE, BJ-IF-FIX | the AC is the absence of a lock; no deterministic outcome can be asserted | T-12 records the legacy outcome; a person decides under ADR-007 (T-01) |
| AC-3.5 | TA-05 | absence: no screen calls the availability route | recorded search (T-32) |
| AC-7.4 | MR-04 | absence: no caller of the job-route multi-part reserve | recorded search (T-32) |
| AC-9.8 | RL-08 | absence: no in-subject caller of `POST /api/reservations/{id}/release` (the route itself is exercised by #44 and #51) | recorded search (T-32) |
| AC-12.2 | AN-02 | absence: the shell validates no input | recorded search (T-32) |
| AC-12.6 | AN-06 | absence: no browser storage in the shell | recorded search (T-32) |
| AC-12.8 | AN-08, AN-IF-AUTH-NONE, AN-IF-AUTH-ADD | absence of a sign-in, role or access rule; ADR-008 may change it | recorded search; a person decides under ADR-008 (T-02); an added authentication is new scope with no scenario |
| AC-13.2 | HW-02 | absence: the page has no input | recorded search (T-32) |
| AC-13.6 | HW-06 | absence: the page reads and writes nothing | recorded search (T-32) |
| AC-13.7 | HW-07 | absence: the page makes no call that could fail | recorded search (T-32) |
| AC-13.8 | HW-08 | absence: no branch beyond the cell colour (that branch is AC-13.5, HW-05) | recorded search (T-32) |
| AC-14.2 | SS-02 | absence: no validated start-up setting | recorded search |
| AC-14.3 | SS-03 | absence: the back end renders no page | recorded search |
| AC-14.5 | SS-06 | absence: no start-up error handling beyond the framework | recorded search |

### Partly NEEDS-EVIDENCE (2): a runnable part and an unknown part

| AC | Scenario | Runnable part | Unknown part | What closes it |
|---|---|---|---|---|
| AC-3.3 | TA-03, EC-03 | 400 for `start=abc` and for an end not after the start | a missing `start` or `end` is framework-produced | T-09 capture |
| AC-3.4 | TA-04, DM-12 | the call is refused before any backend call (zero fetches) | the exact rejection text comes from the MCP library and zod | T-22 captures legacy and upgraded text (A-13) |

### Covered only in part by their own AC (reported for completeness)

| AC | Scenario | Gap |
|---|---|---|
| AC-10.2 | LR-02, EC-04 | the unknown-sku half is pinned by baseline #97; the non-numeric `jobId` half is NEEDS-EVIDENCE until T-09 (E1 register) |
| AC-4.9 | JB-09, JB-IF-*, DM-IF-* | the expected tool text depends on the ADR-011 decision (T-03) and the replacement wording is NEEDS-EVIDENCE |
| AC-8.3 | CF-03, CF-IF-* | the message after a rejection depends on the ADR-012 decision (T-04); the fix wording is NEEDS-EVIDENCE |
| AC-12.3, AC-13.1, AC-13.3 | AN-IF-*, HW-IF-* | stack-name strings depend on the ADR-018 decision (T-06) |

### The 61 ACs that no baseline test exercises, and where each is covered

AC-1.1 TR-01; AC-1.3 TR-03 (NE); AC-1.4 TR-04; AC-1.5 TR-05; AC-1.7 TR-07; AC-1.8 TR-08; AC-2.2 BJ-02 (NE); AC-2.4 BJ-04; AC-2.5 BJ-05; AC-2.8 BJ-07; AC-2.10 BJ-09 (NE); AC-3.1 TA-01; AC-3.2 TA-02; AC-3.3 TA-03 (partly NE); AC-3.4 TA-04 (partly NE); AC-3.5 TA-05 (NE); AC-3.6 TA-06; AC-3.7 TA-07; AC-3.8 TA-08; AC-4.4 JB-04; AC-4.5 JB-05; AC-4.7 JB-07; AC-4.9 JB-09; AC-5.4 PS-04; AC-5.5 PS-05; AC-6.5 RP-05; AC-6.6 RP-06; AC-7.4 MR-04 (NE); AC-8.3 CF-03; AC-8.6 CF-06; AC-8.8 CF-08; AC-9.3 RL-03; AC-9.8 RL-08 (NE); AC-10.3 LR-03; AC-10.4 LR-04; AC-10.5 LR-05; AC-11.1 DM-01; AC-11.3 DM-03; AC-11.4 DM-04; AC-11.10 DM-10; AC-12.1 AN-01; AC-12.2 AN-02 (NE); AC-12.3 AN-04; AC-12.4 AN-03; AC-12.5 AN-05; AC-12.6 AN-06 (NE); AC-12.7 AN-07; AC-12.8 AN-08 (NE); AC-13.1 HW-01; AC-13.2 HW-02 (NE); AC-13.3 HW-03; AC-13.4 HW-04; AC-13.5 HW-05; AC-13.6 HW-06 (NE); AC-13.7 HW-07 (NE); AC-13.8 HW-08 (NE); AC-14.1 SS-01; AC-14.2 SS-02 (NE); AC-14.3 SS-03 (NE); AC-14.5 SS-06 (NE); AC-14.6 SS-05. That is 61 ids; "NE" marks a row with no runnable assertion.

### Open-decision scenarios (conditional, not decided here)

BJ-IF-REPLICATE and BJ-IF-FIX (ADR-007, T-01); AN-IF-AUTH-NONE and AN-IF-AUTH-ADD (ADR-008, T-02); JB-IF-REPLICATE, JB-IF-FIX, DM-IF-REPLICATE, DM-IF-FIX (ADR-011, T-03); CF-IF-REPLICATE and CF-IF-FIX (ADR-012, T-04); AN-IF-CONFIRM, AN-IF-REJECT, HW-IF-CONFIRM, HW-IF-REJECT (ADR-018, T-06). Until a person records a choice, the task that depends on it is blocked and the matching scenario set is not run (T-AC-13).
