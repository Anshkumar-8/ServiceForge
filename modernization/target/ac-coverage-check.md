# AC coverage check

Status: draft. **Hand-derived. No script ran.** If a runner is added later, its output takes precedence.

Scope: 3 + 35 + 14 + 14 + 12 = 78 legacy criteria. F1: 3 clauses (a, b, c). F2: R1–R35 (35). F3: T1–T14 (14). F4: L1–L14 (14). F5: AC1–AC12 (12). Plus target-only T-AC-1…T-AC-6.

| Feature | Criteria | Covered by | Weak or gap |
|---|---|---|---|
| F1 | a, b, c | `technician-availability.md` TA-01…09, BJ-01…06 | F1-a frontend (TA-09) has no legacy spec |
| F2 | R1–R35 | `reserve-part.md` RP-01…22, `confirm-release-reservation.md` CR-01…06 | R28 (F1 models unchanged) is covered by the whole F1 suite, not one scenario. R29 covered by EC-01, EC-02. R30 is manual in legacy (RP-22). |
| F3 | T1–T14 | CR-07…18, `dispatcher-mcp.md` MC-01, MC-02, MC-05 | T14 is manual in legacy (CR-18) |
| F4 | L1–L14 | `low-stock.md` LS-01…14 | none |
| F5 | AC1–AC12 | `job-board.md` JB-01…12 | AC11 accessibility is partially covered (JB-11) |
| Target-only | T-AC-1…6 | BJ-05 (T-AC-2), PC-01…04 (T-AC-3), MC-09 (T-AC-4), DG-05 (T-AC-5), DG-01…04 (T-AC-6), DG-07 (T-AC-1) | none |

## Gaps to close before the gate

1. F2-R28 has no single scenario (by design; whole-suite check).
2. F1-a frontend, F2-R30, F3-T14 rely on new frontend specs that do not exist in legacy.
3. EC-03 and BJ-06 depend on the unmeasured `@Valid` body (A-5).
