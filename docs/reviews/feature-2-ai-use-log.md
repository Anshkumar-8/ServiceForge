# AI-use log and reflection: C2 review layer

## Log
| # | Prompt (short) | Returned | What I changed or rejected |
|---|---|---|---|
| 1 | Build checklist, review agent, secrets hook, wiring | Checklist (5 areas, 6 seeded failures), read-only agent, regex hook | Hook first let unreadable input through; changed to fail closed. A second edit to the path logging did not apply and was not needed |
| 2 | Test hook with a fake key | First tests gave a false "pass" | My test JSON was invalid (raw newline); rebuilt the payloads with node, then proved the block through the real `Write` tool |
| 3 | Review run 1 (stand-in agent) | No-Ship, 2 Fails | Verified both in code before acting; fixed both |
| 4 | Review run 2 (real agent) | No-Ship, 1 Fail plus items | Reproduced the malformed-JSON defect on a throwaway backend; added Confirm UI |
| 5 | Review run 3 | Ship only after 4 human decisions | Did not extend the fix scope to the pre-existing numeric coercion; recorded it for a human |

**Honest limits:** no Jira in this repo (spec file used as the story); no gitleaks (regex script, 6 patterns); the secrets log is local and git-ignored; run 1 used a general-purpose agent without a tool allowlist; the R30 click-through is not done.

## Reflection (to confirm in your own words)
- **What did the review agent catch that qa-agent structurally could not?** Missing length caps, a non-`ApiError` body on one route, and a required Confirm button that did not exist. None is an AC the tester was given, and R30 was never executed.
- **If it caught nothing on a clean first run, is the code clean or is the checklist soft?** It did not: the first run was No-Ship. Run 3 found no Fail only after the fixes; its four open items are all "needs a human".
- **Which AC came closest to being satisfied only superficially?** R30. The spec recorded a manual pass including Confirm, while the screen had no Confirm button. R29 is second: tested on one route only.
