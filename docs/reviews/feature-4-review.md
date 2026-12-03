# Review report: Feature 4 (Low-stock list)

- **Story:** `pipeline/features/feature-4-low-stock-list.md` (L1-L14 used as AC ids)
- **Base:** `fc58322` (HEAD of `day10-pipeline-integration`). **Head:** uncommitted working tree
- **Date:** 2026-12-03. **Reviewer:** `.claude/agents/review-agent.md` (read-only, invoked explicitly)
- **Checklist:** `.claude/rules/review-checklist-rule.md`. **Secrets evidence:** `.claude/hook-logs/secrets-scan.log` (read, not re-run)
- **Scope:** `PartService.java`, `DispatchController.java`, the two `Feature4LowStock*Test` files, the Feature 4 spec, decisions, ADR, design review and `pipeline/feature4/*`. Feature 2 item ids were applied to the equivalent Feature 4 artefact.
- **Not run:** build, tests, secrets scan. The tester's 120-test result is context only, not evidence for any Pass.

## 1. Jira AC verification
| ID | Verdict | Evidence | Note |
|---|---|---|---|
| AC-1.1 | Pass | `DispatchController:75-92` (`getLowStockParts`), `PartService:71-84` (`listLowStock`); every L1-L14 has a production path | Per-AC map below |
| AC-1.2 | Pass | Every AC that states a body, an order or a state change is asserted on that, not only on status | L13 is status plus "state unchanged", as the spec allows |
| AC-1.3 | Pass | L7/L8 follow a real `DELETE` and a job cancel and assert the part leaves the list; L3 asserts `quantityOnHand` 10 vs `available` 1; L10/L13 compare state before and after | Side effects observed, not assumed |
| AC-1.4 | **Needs Human Decision** | Spec status says "awaiting human review of A1-A8 and OQ1-OQ4"; `feature-4-decisions.md` is "PROPOSED DEFAULTS, not yet confirmed"; design review lists 5 unanswered human questions | Code and tests already encode the defaults (F1) |
| AC-1.5 | Pass | Digits-only is recorded in spec A4 and decisions D2; 405 body is D6, reserved route D5, negative backstop D3 | No code-vs-spec disagreement unrecorded |

| AC | Production path | Test |
|---|---|---|
| L1 | `PartService:76-82` filter, sort available then id, rows from `row()` | `ApiTest:83-93` (length, order, fields, exactly 6 keys) |
| L2 | `:78` `<= threshold` | `:97-104` (3 includes CTR-24V, 2 drops it) |
| L3 | `:78` compares `available` from `row()` | `:107-115` |
| L4, L5, L6 | same filter and `thenComparing(id)` | `:119-146`, service test `l1_l5_...` |
| L7, L8, L9 | derived availability, `availableOf` unchanged | `:150-187` (DELETE, job cancel, HELD/RELEASED/REJECTED/CONFIRMED) |
| L10 | `DispatchController:78-86` regex, parse, overflow; `PartService:72-74` backstop | `:190-234`, service tests (ApiError shape, no echo, repeated param, state unchanged) |
| L11 | same regex | `:238-262` (`+3` via `%2B3` and `.param`, space, `-0` all 400; `00` is 200) |
| L12 | returns empty list, no 404 mapping | `:266-281` HTTP-level `[]`; service twin |
| L13 | no write in `listLowStock`; GET mapping only | `:285-310` |
| L14 | diff is additions only | `:314-339`; Features 1-3 by the full suite |

## 2. Quality audit
| ID | Verdict | Evidence | Note |
|---|---|---|---|
| QA-2.1 | Pass | No new `@Autowired`; package-by-layer kept | |
| QA-2.2 | Pass | Controller only parses and wraps; the digit syntax check is input parsing, not a stock rule | `>= 0` is also in the service |
| QA-2.3 | Pass | Endpoint traces to S1/L1, method to S2, backstop to D3 | No extra file or endpoint |
| QA-2.4 | Pass | No `TODO`, `System.out`, `printStackTrace`; imports used | |
| QA-2.5 | Pass | `PartService:75` `synchronized (lock)` wraps the read | Pure read |

## 3. Security review
| ID | Verdict | Evidence | Note |
|---|---|---|---|
| SEC-3.1 | Pass | `CLEAN baseline` lines for both changed main files, both test files, decisions, spec, ADR, design review and `pipeline/feature4/*`; no BLOCKED line concerns a Feature 4 file | Log is local only |
| SEC-3.2 | Pass | `threshold` only reaches a regex, `parseInt` and an in-memory filter | |
| SEC-3.3 | Pass | Null, empty, non-digit, sign, decimal, repeated and overflow rejected; negatives rejected in the service | Leading-zero string length not capped; bounded by `int`, never stored or echoed |
| SEC-3.4 | Pass | Fixed message names `threshold`, never echoes input; tests assert no `status`/`error`/`path` fields | 405 and trailing-slash 404 bodies are Spring defaults (D6) |
| SEC-3.5 | Pass | New code never touches notes | |
| SEC-3.6 | Pass | No change under `mcp-server/` | Not applicable |
| SEC-3.7 | Pass | Fixtures use `"tester"` and fake SKUs | |

## 4. Compliance
| ID | Verdict | Evidence | Note |
|---|---|---|---|
| CMP-4.1 | Pass | No `45`, `TRAVEL_BUFFER` or overlap call in the new code | `DispatchController:55` is pre-existing |
| CMP-4.2 | Pass | `bypass_injectionTextInReservationNotes...` | Weak form: the strong notes-vs-no-notes test is in the Feature 2 suite |
| CMP-4.3 | Pass | `pom.xml` unchanged; errors use `ApiError` | |
| CMP-4.4 | Pass | `model/`, `dto/`, `JobController`, `ReservationController`, `TechnicianAvailabilityService` unchanged | |

## 5. Design alignment
| ID | Verdict | Evidence | Note |
|---|---|---|---|
| DES-5.1 | Pass | Feature 2 D3 reused through `row()`; Feature 4 D1-D7 match the code | The decisions themselves are unconfirmed (F1) |
| DES-5.2 | Pass | No alert, reorder, stored threshold, pagination, MCP tool or Angular screen | |
| DES-5.3 | Pass | No new package | |
| DES-5.4 | Pass | `ReservationController` unchanged; `DELETE` still removes the row from availability | |

## Seeded failure conditions
None of the six fired on this diff, so this run does not by itself show the checklist flipping to No-Ship. That was shown on Feature 2 (`feature-2-review-history.md`: two No-Ships).

## Findings
1. **F1 (AC-1.4, Needs Human Decision):** the feature owner confirms or changes D2 (digits-only), D3 (negative backstop), D5 (`low-stock` reserved), D6 (Spring default 405/404 bodies), D7 (sorting, no `reserved` field), A3 (`threshold` required), A8 (`[]` for no match) and the 5 open questions in the design review. Flip `feature-4-decisions.md` from PROPOSED to confirmed. If an answer changes, the developer and tester steps repeat for that item only.
2. **F2 (info):** L13 checks status only; the real 405 body is Spring's default JSON. Part of F1.
3. **F4 (weak test, not a Fail):** `l11_plusThreeEncodedIs400` stayed green under sabotage S4; the `.param("+3")` test is what pins the rule. On a real server `%2B3` does return a 400 (checked live on port 8085).
4. **F5 (stale text):** spec status line still says "Spec only; awaiting human review" and the artifacts line says tests are still to be added. Update after F1.

**Recommendation: Ship only after the feature owner decides F1.** If every default is accepted, the recommendation becomes Ship with no code change.
- **Works:** every L1-L14 has a production path and an asserting test; 120 tests green and seven sabotage breaks caught (context only).
- **Should not ship this way:** the one open item is process. Behaviour is built on defaults no human has confirmed.
- **Clean areas:** secrets CLEAN, no change to `pom.xml`, Feature 1 contract, `ReservationController`, MCP server or frontend. The only source change is two additive blocks.
