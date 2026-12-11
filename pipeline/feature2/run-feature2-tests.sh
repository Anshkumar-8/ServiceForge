#!/usr/bin/env bash
# Pipeline stage: run the Feature 2 tests after a reservation file is edited.
# Used by the Claude Code PostToolUse hook (see pipeline/feature2/pipeline-wiring.md).
# Reads the hook's JSON from stdin; only acts when the edited file is reservation code or a Feature 2 test.
# Exit code 2 sends the failure output back to the agent; 0 means pass or "not relevant".

input="$(cat)"
file="$(printf '%s' "$input" | grep -o '"file_path"[[:space:]]*:[[:space:]]*"[^"]*"' | head -1 | sed 's/.*:[[:space:]]*"\(.*\)"/\1/' | tr '\\' '/')"

case "$file" in
  */backend/src/main/java/com/serviceforge/service/PartService.java|\
  */backend/src/main/java/com/serviceforge/service/*Reservation*.java|\
  */backend/src/main/java/com/serviceforge/service/*Critic*.java|\
  */backend/src/main/java/com/serviceforge/controller/ReservationController.java|\
  */backend/src/main/java/com/serviceforge/controller/DispatchController.java|\
  */backend/src/test/java/com/serviceforge/*/Feature2*.java) ;;
  *) exit 0 ;;
esac

cd "$(dirname "$0")/../../backend" || exit 0
out="$(mvn -q test 2>&1)"
status=$?
if [ $status -ne 0 ]; then
  printf 'Feature 2 tests FAILED after editing %s\n' "$file" >&2
  printf '%s\n' "$out" | grep -E "Tests run:.*Fail|<<< FAILURE|expected:" | head -8 >&2
  exit 2
fi
exit 0
