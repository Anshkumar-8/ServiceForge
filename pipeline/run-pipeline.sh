#!/usr/bin/env bash
# Runs the deterministic part of the "develop this feature" pipeline and checks every stage's artifact.
# It does NOT call an LLM. The agent stages (BA, design, developer, tester, review) are run by Claude Code
# per pipeline/orchestration.md; this script is the gate that proves each one left the right file behind
# and that the code, the guardrails and the memory still work.
#
# Usage: bash pipeline/run-pipeline.sh <feature-number> [task description for the memory read]
#   e.g. bash pipeline/run-pipeline.sh 2 "reserve parts for a job"
# Exit code: 0 = every stage gate passed, 1 = at least one gate failed. Nothing is written except memory_pipeline/ output.

set -u
cd "$(dirname "$0")/.." || exit 1
F="${1:-2}"
TASK="${2:-reserve parts for a job and release}"
BRANCH="$(git branch --show-current 2>/dev/null || echo main)"
PASS=0; FAIL=0; NOTE=0
ok()   { printf '  [PASS] %s\n' "$1"; PASS=$((PASS+1)); }
bad()  { printf '  [FAIL] %s\n' "$1"; FAIL=$((FAIL+1)); }
note() { printf '  [NOTE] %s\n' "$1"; NOTE=$((NOTE+1)); }
has()  { [ -f "$1" ] && ok "$2: $1" || bad "$2: missing $1"; }
stage(){ printf '\n== %s\n' "$1"; }

SPEC="$(ls pipeline/features/feature-${F}-*.md 2>/dev/null | head -1)"
DEC="pipeline/decisions/feature-${F}-decisions.md"
# Where each feature keeps its design and test artifacts (Feature 2 predates the pipeline/design and pipeline/featureN layout).
if [ "$F" = "2" ]; then
  ADR="session-03/architecture-adr.md"; DREV="session-03/design-review.md"; PLAN="session-03/implementation-plan.md"
  TDIR="pipeline/feature2"
else
  ADR="pipeline/design/feature-${F}-adr.md"; DREV="pipeline/design/feature-${F}-design-review.md"; PLAN=""
  TDIR="pipeline/feature${F}"
fi
fi_ac="$(grep -m1 'Definition of Done' "$SPEC" 2>/dev/null | grep -oE '[A-Z]+1-[A-Z]+[0-9]+' | head -1)"   # e.g. L1-L14
if [ -n "$fi_ac" ]; then ACPFX="$(echo "$fi_ac" | grep -oE '^[A-Z]+')"; ACN="$(echo "$fi_ac" | grep -oE '[0-9]+$')"; fi

stage "0  Entry and standards (the files every agent reads first)"
has AGENTS.md "entry file"; has CLAUDE.md "Claude entry"; has pipeline/orchestration.md "orchestration"
for r in pipeline/rules/*.md; do ok "rule present: $r"; done
has .claude/rules/review-checklist-rule.md "review standard"
for a in ba-agent design-agent design-review-agent developer-agent tester-agent review-agent; do
  grep -q "$a" pipeline/orchestration.md && ok "orchestration references $a" || bad "orchestration does not reference $a"
done

stage "1  Memory read (before the work; Session 4-5)"
MEMCP=""
if [ -d memory_pipeline/target/classes ] && command -v mvn >/dev/null; then
  (cd memory_pipeline && mvn -q dependency:build-classpath -Dmdep.outputFile=../.claude/hook-logs/memcp.txt >/dev/null 2>&1) \
    || { mkdir -p .claude/hook-logs; (cd memory_pipeline && mvn -q dependency:build-classpath -Dmdep.outputFile=../.claude/hook-logs/memcp.txt >/dev/null 2>&1); }
  [ -s .claude/hook-logs/memcp.txt ] && MEMCP="memory_pipeline/target/classes;$(cat .claude/hook-logs/memcp.txt)"
fi
if [ -n "$MEMCP" ]; then
  OUT="$(java -Dmemory.store=memory_pipeline/memory_store.json -cp "$MEMCP" memory.Main read "$BRANCH" "$TASK" 2>&1)"
  echo "$OUT" | grep -q "references=\[mem-" && ok "memory returned relevant facts for: $TASK" || bad "memory returned nothing for: $TASK"
  echo "$OUT" | grep -E "tokens used" | sed 's/^/        /'
else
  bad "memory pipeline not built (run: cd memory_pipeline && mvn package)"
fi

stage "2  BA: spec exists and has a Definition of Done (Session 2)"
if [ -n "$SPEC" ]; then
  ok "spec: $SPEC"
  grep -q "Definition of Done" "$SPEC" && ok "spec has a Definition of Done" || bad "spec has no Definition of Done"
  N="$(grep -oE "^\| ${ACPFX:-R}[0-9]+ " "$SPEC" | sort -u | wc -l)"; [ "$N" -ge 5 ] && [ "$N" -eq "${ACN:-$N}" ] && ok "spec lists $N acceptance criteria (${ACPFX}-ids), matching its Definition of Done" || bad "spec lists $N ${ACPFX:-?}-ids but its Definition of Done says ${ACN:-?}"
else bad "no spec for feature $F under pipeline/features/"; fi

stage "3  Design: ADR and design review exist (Session 3)"
has "$ADR" "ADR"
has "$DREV" "design review"
[ -n "$PLAN" ] && has "$PLAN" "implementation plan"
grep -qE "^\*\*Decision|Decision:|^## ([0-9]+\. )?Decision" "$ADR" 2>/dev/null && ok "ADR states a Decision" || bad "ADR has no Decision section"
grep -qiE "Decide|Recommendation|Improve|Approve" "$DREV" 2>/dev/null && ok "design review reached a decision" || bad "design review has no decision"

stage "4  Developer: the code builds and Feature 1 is untouched (Session 1-2, 6)"
if (cd backend && mvn -q -DskipTests compile >/dev/null 2>&1); then ok "backend compiles"; else bad "backend does not compile"; fi
git diff --quiet origin/main -- backend/src/main/java/com/serviceforge/model/Job.java 2>/dev/null \
  && ok "Feature 1 model Job.java unchanged vs main" || note "Job.java differs from origin/main (check it is the overlap fix only)"
grep -q "TRAVEL_BUFFER_MINUTES" backend/src/main/java/com/serviceforge/service/TechnicianAvailabilityService.java \
  && ok "Feature 1 travel buffer constant present" || bad "travel buffer constant missing"
grep -rEn "[^A-Za-z_]45[^0-9]" backend/src/main/java/com/serviceforge/service/PartService.java backend/src/main/java/com/serviceforge/controller/ReservationController.java 2>/dev/null \
  | grep -v "^\s*//" | grep -q . && bad "reservation code hardcodes 45 (overlap-checks.md)" || ok "no hardcoded 45 in reservation code (overlap-checks.md)"
[ -f "$DEC" ] && ok "decisions logged: $DEC" || bad "no decisions file $DEC"

stage "5  Tester: the full backend suite (Session 8)"
T="$(cd backend && mvn test 2>&1 | grep -E 'Tests run: [0-9]+, Failures: [0-9]+, Errors: [0-9]+, Skipped: [0-9]+$' | tail -1)"
echo "$T" | grep -q "Failures: 0, Errors: 0" && ok "backend tests green: ${T#*Tests run: }" || bad "backend tests failing: $T"
has "$TDIR/ac-coverage.md" "AC-to-test map"; has "$TDIR/sabotage-check.md" "sabotage check"
MISSING=""; for i in $(seq 1 "$ACN"); do grep -q "| ${ACPFX}$i |" "$TDIR/ac-coverage.md" 2>/dev/null || MISSING="$MISSING ${ACPFX}$i"; done
[ "$ACN" -ge 5 ] && [ -z "$MISSING" ] && ok "every AC ${ACPFX}1-${ACPFX}${ACN} is in the coverage map" || bad "ACs missing from coverage map:$MISSING (spec has $ACN)"
grep -qiE "caught|fail" "$TDIR/sabotage-check.md" 2>/dev/null && ok "sabotage check records tests failing when code is broken" || bad "sabotage check shows no failing test"

stage "6  Guardrails and the MCP server (Session 6-7)"
if (cd mcp-server && npm test >/dev/null 2>&1); then ok "MCP server guardrail tests pass"; else bad "MCP server tests fail"; fi
grep -q "serviceforge-dispatch" .mcp.json && ok ".mcp.json registers the dispatcher server" || bad ".mcp.json missing the dispatcher"
has pipeline/rules/job-notes-injection-guardrail.md "injection rule"

stage "7  Secrets gate (Session 9)"
grep -q "PreToolUse" .claude/settings.json && ok "PreToolUse hook configured" || bad "PreToolUse hook missing"
FAKE="AKIA""IOSFODNN7EXAMPLE"
printf '{"tool_name":"Write","tool_input":{"file_path":"x.txt","content":"key=%s"}}' "$FAKE" | node pipeline/feature2/secrets-scan-hook.mjs >/dev/null 2>&1
[ $? -eq 2 ] && ok "hook blocks a planted key (exit 2)" || bad "hook did NOT block a planted key"
printf '{"tool_name":"Write","tool_input":{"file_path":"x.txt","content":"hello"}}' | node pipeline/feature2/secrets-scan-hook.mjs >/dev/null 2>&1
[ $? -eq 0 ] && ok "hook allows clean content (exit 0)" || bad "hook blocked clean content"

stage "8  Review: report exists, follows the checklist, can say No-Ship (Session 9)"
REP="docs/reviews/feature-${F}-review.md"
has "$REP" "review report"
for s in "## 1. Jira AC" "## 2. Quality" "## 3. Security" "## 4. Compliance" "## 5. Design"; do
  grep -q "$s" "$REP" 2>/dev/null && ok "report section: $s" || bad "report missing section: $s"
done
grep -qE "Recommendation: .*(Ship|No-Ship)" "$REP" 2>/dev/null && ok "report ends in a Ship/No-Ship recommendation" || bad "no recommendation in report"
grep -lq "No-Ship" docs/reviews/*history*.md 2>/dev/null && ok "the review stage has said No-Ship before (evidence it can block): $(grep -l 'No-Ship' docs/reviews/*history*.md | head -1)" || bad "the review stage has never said No-Ship (rubber-stamp risk)"
grep -qE "Fail" "$REP" 2>/dev/null || note "this feature's report has no Fail rows; the No-Ship proof is repo-wide, not per feature"

stage "9  Memory write-back: facts from this feature are in the store (Session 5)"
if [ -n "$MEMCP" ]; then
  C="$(grep -c "sourceTask.*feature-${F}" memory_pipeline/memory_store.json)"
  [ "$C" -ge 3 ] && ok "memory store holds $C Feature $F records" || bad "memory store holds only $C Feature $F records (need 3+)"
  grep -q "feature-${F}/review" memory_pipeline/memory_store.json && ok "review findings are in memory" || bad "no review-layer facts in memory (write them with pipeline/memory-write.sh)"
fi

printf '\n== Summary: %d passed, %d failed, %d notes\n' "$PASS" "$FAIL" "$NOTE"
[ "$FAIL" -eq 0 ] && echo "PIPELINE OK: every gate passed for feature $F" || echo "PIPELINE BROKEN: fix the [FAIL] lines above"
[ "$FAIL" -eq 0 ]
