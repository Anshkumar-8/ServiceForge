# A1 journal: repo and pipeline reflection

DRAFT written from the repo as it is today. Edit it into your own words before you submit it.

1. "Develop this feature" is a standing instruction. It runs memory read, BA, design, developer, tester, review and memory write in that order (`pipeline/orchestration.md`), and each stage must leave a file behind (`pipeline/run-pipeline.sh` checks it).
2. Agents and skills are plain markdown under `.claude/`; the same rules are readable from `AGENTS.md` and `.github/`, so more than one tool can use them.
3. Rules grow from shipped bugs. The double-booking bug became `pipeline/rules/overlap-checks.md`, and the notes-injection concern became `job-notes-injection-guardrail.md`.
4. A critic exists: `review-agent` judges code against `.claude/rules/review-checklist-rule.md` and ends with Ship or No-Ship. A `PreToolUse` hook blocks writes that contain a secret.
5. Memory exists in `memory_pipeline/` (read and write wrappers), so later features can retrieve earlier decisions instead of relying on chat history.
6. Guardrails exist where the risk is real: the MCP server is read-only by default, writes need confirmation, output is redacted and calls are capped.
7. What surprised me: the first generated Feature 1 looked correct but allowed overlapping bookings. A passing demo is not a proof.
8. What I would improve first: enforce the pipeline in code. Today the agents are run by Claude Code, not by the script, so the script only checks the results.
9. Weakness I found: the retry limit of three is a written rule only. Nothing stops an agent from retrying a fourth time.
10. A second weakness: there is no state or resume file, so a stopped run restarts from the memory read.
11. Open question: who should approve a refund-style or write action: the model (a `confirmed` flag) or a human outside the model?
