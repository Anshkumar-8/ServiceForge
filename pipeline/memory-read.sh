#!/usr/bin/env bash
# Pipeline step 0: fetch only the memory facts relevant to a task (Session 5 read path, 500-token ceiling).
# Usage: bash pipeline/memory-read.sh "<task description>"   (branch = current git branch)
cd "$(dirname "$0")/.." || exit 1
BRANCH="$(git branch --show-current 2>/dev/null || echo main)"
[ -d memory_pipeline/target/classes ] || (cd memory_pipeline && mvn -q -DskipTests package) || exit 1
mkdir -p .claude/hook-logs
[ -s .claude/hook-logs/memcp.txt ] || (cd memory_pipeline && mvn -q dependency:build-classpath -Dmdep.outputFile=../.claude/hook-logs/memcp.txt) || exit 1
exec java -Dmemory.store=memory_pipeline/memory_store.json -cp "memory_pipeline/target/classes;$(cat .claude/hook-logs/memcp.txt)" memory.Main read "$BRANCH" "$*"
