# Feature 2 review: run history

The review stage ran three times. Runs 1 and 2 are the evidence that the checklist can say No-Ship. Findings were verified against the code by me before any fix.

| Run | Reviewer | Result | Findings | What I did |
|---|---|---|---|---|
| 1 | general-purpose subagent following `review-agent.md` (the real agent was not registered until Claude Code reloaded) | **No-Ship** | **Fail** SEC-3.3: `requestId` and `user` had no length cap (stored forever, echoed in the 409 message). **Fail** AC-1.5: spec "Artifacts" list names classes that do not exist, no decision recorded. Needs human: AC-1.4 (R30), QA-2.3 | Added a 100-character cap with test `sec33_...` (sabotage-checked), decisions D15 and D16, a note in the spec |
| 2 | `review-agent` (real, read-only) | **No-Ship** | **Fail** AC-1.1: the Angular screen has no Confirm button although D11 and R30 require one. Needs human: AC-1.4, SEC-3.1 (scan log missing 5 changed files), SEC-3.4 (sku route returned Spring's default body for malformed JSON). I confirmed the Confirm gap and the malformed-body defect directly on a throwaway backend | Added Confirm to the Angular screen (`ng build` compiles), a bad-body handler on the sku route with test `r29_skuRoute...` (sabotage-checked), baseline-scanned the five files, decisions D17 and D18, marked spec R30 stale |
| 3 | `review-agent` | **Ship only after four human decisions** | No Fail. Needs human: AC-1.4, AC-1.5, QA-2.3, SEC-3.3 (pre-existing numeric coercion on the sku route) | Final report: `feature-2-review.md` |

## What the tester (C1) structurally could not see
- 91 and 92 tests were green while: `requestId` / `user` were unbounded, the sku route returned a non-`ApiError` body on bad JSON, and the UI had no Confirm button that the spec requires.
- Why: no AC states a length limit, R29 was only tested on the job route, and R30 was never run by an agent.

## Hook evidence
- Live `Write` of a file with a fake AWS key was blocked by the `PreToolUse` hook; the file never existed (`docs/reviews/` did not exist afterwards).
- Offline cases: fake AWS key, hardcoded password, private-key block and unparseable input all exit 2; clean content and an env-var read exit 0.
- First version of the hook let unparseable input through; changed to fail closed.
