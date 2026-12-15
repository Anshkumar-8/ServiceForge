# Gate: E1 Phases 3-4 (specify and document)

Gate: PENDING

Evidence for the person signing:
- Phase 3 `feature-validator`: round 1 score 93 REJECTED (one INCORRECT: AC-2.9 travel buffer); round 2 score 95.4 APPROVED (orchestrator-recomputed). Scope decision: full (`specify/scope-decision.md`, itself `Gate: PENDING`).
- Phase 4 test baseline: 163 rows = 163 raw passes (checked by the orchestrator against `regression-baseline-raw.json`); 13 Karma specs listed as not run; 61 gap scenarios = 61 uncovered ACs.
- Phase 4 C4 as-is (`arch-reviewer`): six rounds, scores 84, 93, 94, 92, 90, 93 (orchestrator-recomputed). **The gate was never reached.** Round 6 cap exhausted. Every round-6 finding but one was cleared; the last finding (05-tech-stack.md:87, Node engine citation) was corrected by the orchestrator after round 6 and has NOT been re-reviewed.
- Open evidence gaps: npm audit and Maven CVE scans not run; frontend Karma specs not run; dev-server port unknown.

A person decides: accept the C4 set as is, or authorise a further review round. Sign by changing `Gate: PENDING` to `Gate: APPROVED` with a name and date. Agents never do this. After signing, record the SHA-256 of `scan/nfr-baseline.md`, `scan/compliance-map.md` and `document/test-baseline/regression-baseline.md` in `gates/locks.json`.

Acceptance note (2026-12-14): the repository owner accepted this set in chat, including the C4 set as it stands with the unreviewed one-line fix to 05-tech-stack.md:87, and asked to continue to E2. This is not a signature. The gate stays PENDING until a person edits the Gate line above.
