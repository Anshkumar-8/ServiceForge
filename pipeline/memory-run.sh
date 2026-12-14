#!/usr/bin/env bash
# Records every agent-memory read/write of a run, with real numbers from the memory tool.
#
#   bash pipeline/memory-run.sh start  <type>                       # new run folder
#   bash pipeline/memory-run.sh read   <type> "<task>"              # wraps pipeline/memory-read.sh
#   bash pipeline/memory-run.sh write  <type> <MAIN|BRANCH> <decision|fact|context> <task-name> "<text>"
#   bash pipeline/memory-run.sh report <type>                       # (re)builds memory.md
#
# <type> is e.g. reverse-engineering or target-engineering.
# Run folder: pipeline/runs/<type>/<run-id>/   (memory-ops.tsv = raw log, memory.md = report)
# Only numbers the tool prints are recorded. Anything else is written as "not reported".
cd "$(dirname "$0")/.." || exit 1
STORE=memory_pipeline/memory_store.json
CMD="${1:-}"; TYPE="${2:-}"
[ -n "$CMD" ] && [ -n "$TYPE" ] || { sed -n '2,10p' "$0"; exit 1; }
BASE="pipeline/runs/$TYPE"
mkdir -p "$BASE"

records() { python -c "import json,sys;print(len(json.load(open('$STORE'))))" 2>/dev/null || echo "not reported"; }
bytes()   { wc -c < "$STORE" 2>/dev/null | tr -d ' ' || echo "not reported"; }
now()     { date -u +%Y-%m-%dT%H:%M:%SZ; }
current() { [ -s "$BASE/CURRENT" ] && cat "$BASE/CURRENT"; }

run_dir() {
  local id; id="$(current)" || { echo "no active run for $TYPE: run 'start $TYPE' first" >&2; exit 1; }
  echo "$BASE/$id"
}

log_op() { # op task tokens ceiling refs outcome rec_before rec_after bytes_before bytes_after exit
  printf '%s\t%s\t%s\t%s\t%s\t%s\t%s\t%s\t%s\t%s\t%s\t%s\n' "$(now)" "$@" >> "$(run_dir)/memory-ops.tsv"
}

case "$CMD" in
  start)
    ID="$(date -u +%Y%m%dT%H%M%SZ)-$(git rev-parse --short HEAD 2>/dev/null || echo nogit)"
    mkdir -p "$BASE/$ID"; echo "$ID" > "$BASE/CURRENT"
    printf 'timestamp_utc\top\ttask\ttokens_used\tceiling\treferences\toutcome\trecords_before\trecords_after\tbytes_before\tbytes_after\texit\n' > "$BASE/$ID/memory-ops.tsv"
    printf 'type=%s\nrun_id=%s\nbranch=%s\nstarted_utc=%s\nrecords_at_start=%s\nbytes_at_start=%s\n' \
      "$TYPE" "$ID" "$(git branch --show-current 2>/dev/null)" "$(now)" "$(records)" "$(bytes)" > "$BASE/$ID/run-info.txt"
    echo "started $BASE/$ID"; bash "$0" report "$TYPE" >/dev/null ;;
  read)
    TASK="${3:-}"; RB="$(records)"; BB="$(bytes)"
    OUT="$(bash pipeline/memory-read.sh "$TASK" 2>&1)"; EX=$?
    echo "$OUT"
    TOK="$(echo "$OUT" | sed -n 's/.*tokens used \([0-9]*\) of ceiling \([0-9]*\).*/\1/p' | tail -1)"
    CEIL="$(echo "$OUT" | sed -n 's/.*tokens used \([0-9]*\) of ceiling \([0-9]*\).*/\2/p' | tail -1)"
    REFS="$(echo "$OUT" | sed -n 's/^references=\[\([^]]*\)\].*/\1/p' | tail -1 | tr -d ' ')"
    log_op read "$TASK" "${TOK:-not reported}" "${CEIL:-not reported}" "${REFS:-none}" "n/a" "$RB" "$(records)" "$BB" "$(bytes)" "$EX"
    bash "$0" report "$TYPE" >/dev/null; exit $EX ;;
  write)
    [ $# -ge 6 ] || { echo 'usage: write <type> <MAIN|BRANCH> <decision|fact|context> <task-name> "<text>"'; exit 1; }
    SCOPE="$3"; KIND="$4"; TASK="$5"; shift 5
    RB="$(records)"; BB="$(bytes)"
    OUT="$(bash pipeline/memory-write.sh "$SCOPE" "$KIND" "$TASK" "$*" 2>&1)"; EX=$?
    echo "$OUT"
    ID="$(echo "$OUT" | sed -n 's/.*stored *\(mem-[0-9]*\).*/\1/p' | tail -1)"
    if [ -n "$ID" ]; then OUTCOME="retained"; REFS="$ID"
    elif echo "$OUT" | grep -q REJECTED; then OUTCOME="discarded: $(echo "$OUT" | sed -n 's/.*REJECTED *//p' | tail -1)"; REFS="none"
    else OUTCOME="failed"; REFS="none"; fi
    log_op write "$TASK" "n/a" "n/a" "$REFS" "$OUTCOME" "$RB" "$(records)" "$BB" "$(bytes)" "$EX"
    bash "$0" report "$TYPE" >/dev/null; exit $EX ;;
  report)
    DIR="$(run_dir)"
    python - "$DIR" "$TYPE" <<'PY'
import csv, sys, pathlib
d = pathlib.Path(sys.argv[1]); typ = sys.argv[2]
info = dict(l.strip().split("=", 1) for l in (d / "run-info.txt").read_text().splitlines() if "=" in l)
rows = list(csv.DictReader((d / "memory-ops.tsv").open(), delimiter="\t"))
def num(x):
    try: return int(x)
    except: return None
reads = [r for r in rows if r["op"] == "read"]; writes = [r for r in rows if r["op"] == "write"]
toks = [n for n in (num(r["tokens_used"]) for r in reads) if n is not None]
ceil = next((num(r["ceiling"]) for r in reads if num(r["ceiling"]) is not None), None)
kept = [r for r in writes if r["outcome"] == "retained"]
last = rows[-1] if rows else None
rec_now = last["records_after"] if last else info.get("records_at_start", "not reported")
byt_now = last["bytes_after"] if last else info.get("bytes_at_start", "not reported")
L = []
L.append(f"# Memory report: {typ}\n")
L.append(f"Run ID: `{info['run_id']}` | Branch: `{info.get('branch','')}` | Started (UTC): {info['started_utc']}\n")
L.append("Source: `pipeline/memory-read.sh` and `pipeline/memory-write.sh`, via `pipeline/memory-run.sh`. Only values the tool printed are recorded; anything else says `not reported`.\n")
L.append("## Summary\n")
L.append("| Measure | Value |\n|---|---|")
L.append(f"| Memory reads | {len(reads)} |")
L.append(f"| Memory writes | {len(writes)} ({len(kept)} retained, {len(writes)-len(kept)} discarded or failed) |")
L.append(f"| Tokens injected by reads (total) | {sum(toks) if toks else 'not reported'} |")
L.append(f"| Largest single read | {max(toks) if toks else 'not reported'} of ceiling {ceil if ceil is not None else 'not reported'} |")
L.append(f"| Average per read | {round(sum(toks)/len(toks)) if toks else 'not reported'} |")
L.append(f"| Store records, start -> now | {info.get('records_at_start','not reported')} -> {rec_now} |")
L.append(f"| Store size (bytes), start -> now | {info.get('bytes_at_start','not reported')} -> {byt_now} |\n")
L.append("## Operations\n")
L.append("| Time (UTC) | Op | Task | Tokens / ceiling | References | Outcome | Records before -> after | Exit |\n|---|---|---|---|---|---|---|---|")
for r in rows:
    tc = f"{r['tokens_used']} / {r['ceiling']}" if r["op"] == "read" else "n/a"
    L.append(f"| {r['timestamp_utc']} | {r['op']} | {r['task']} | {tc} | {r['references']} | {r['outcome']} | {r['records_before']} -> {r['records_after']} | {r['exit']} |")
if not rows: L.append("| (no operations yet) | | | | | | | |")
L.append("\n## Not covered\n\nLLM token usage and machine RAM/CPU are not recorded by this report.")
(d / "memory.md").write_text("\n".join(L) + "\n", encoding="utf-8")
print(d / "memory.md")
PY
    ;;
  *) sed -n '2,10p' "$0"; exit 1 ;;
esac
