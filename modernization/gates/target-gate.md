# Gate: E2 Step 1 (target architecture)

Gate: PENDING

Evidence for the person signing:
- `design-validator` iteration 1: 86.1 (requirement-coverage 90, constraint-realism 82, internal-consistency 86, traceability 88, clarity 82), recomputed by the orchestrating session; 0 hard fails. Four minor findings fixed in iteration 2 (not re-scored).
- Mechanical: `e2-checks.mjs architecture` ok; cite-check 0 invalid.
- Inputs: E1 accepted by the owner in chat; E1 gates still PENDING (`architecture-gate.md`, `scope-gate.md`); NFR baseline and compliance map still `Status: draft`; `gates/locks.json` absent.

Decisions that need a person (not defaults to be accepted silently): ADR-007 (unsynchronised booking), ADR-008 (authentication, new scope), ADR-012 ("Confirmed" text after critic rejection), ADR-011 (only fix proposed), C-3, C-4, C-9, and the open assumptions A-5 to A-8, A-11 to A-14 in `target/target-architecture.md` section 8.

A person signs by changing `Gate: PENDING` to `Gate: APPROVED` with a name and date. Agents never do this.
