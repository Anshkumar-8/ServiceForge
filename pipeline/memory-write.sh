#!/usr/bin/env bash
# Pipeline step 6: propose one durable fact to memory. It goes through the retain/discard filter
# (chatter, duplicates and unsourced text are dropped), and is stored with provenance.
# Usage: bash pipeline/memory-write.sh <MAIN|BRANCH> <decision|fact|context> <task-name> "<text>"
cd "$(dirname "$0")/.." || exit 1
[ $# -ge 4 ] || { echo 'usage: memory-write.sh <MAIN|BRANCH> <decision|fact|context> <task-name> "<text>"'; exit 1; }
BRANCH="$(git branch --show-current 2>/dev/null || echo main)"
SCOPE="$1"; TYPE="$2"; TASK="$3"; shift 3
[ -d memory_pipeline/target/classes ] || (cd memory_pipeline && mvn -q -DskipTests package) || exit 1
mkdir -p .claude/hook-logs
[ -s .claude/hook-logs/memcp.txt ] || (cd memory_pipeline && mvn -q dependency:build-classpath -Dmdep.outputFile=../.claude/hook-logs/memcp.txt) || exit 1
exec java -Dmemory.store=memory_pipeline/memory_store.json -cp "memory_pipeline/target/classes;$(cat .claude/hook-logs/memcp.txt)" memory.Main write "$BRANCH" "$SCOPE" "$TYPE" "$TASK" "$*"
