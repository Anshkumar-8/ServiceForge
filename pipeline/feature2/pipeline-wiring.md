# Wiring the tester stage into the pipeline

Goal (homework step g): the tests run automatically after the code changes, so a broken reservation rule is caught without anyone remembering to run them.

## Two stages, one script
| Where | How | Trigger |
|---|---|---|
| Claude Code | `PostToolUse` hook in `.claude/settings.json` runs `pipeline/feature2/run-feature2-tests.sh` | after any Edit or Write on a reservation source file or a `Feature2*` test |
| VS Code / Copilot (hooks are still Preview there) | task `Feature 2 tests` in `.vscode/tasks.json` running `mvn test` in `backend/`, plus a manual or CI step | on demand, or in CI |
| Orchestration | step 3 of `pipeline/orchestration.md`: the tester agent runs after the developer agent, reads `test-plan.md` and the spec fresh | every "develop this feature" run |

## Hook configuration
```json
{
  "hooks": {
    "PostToolUse": [
      {
        "matcher": "Edit|Write",
        "hooks": [
          { "type": "command", "command": "bash pipeline/feature2/run-feature2-tests.sh" }
        ]
      }
    ]
  }
}
```

## What the script does
1. Reads the hook's JSON from stdin and takes the edited `file_path`.
2. Ignores every file that is not reservation code or a Feature 2 test (exit 0, no cost).
3. Runs `mvn -q test` in `backend/`.
4. On failure prints the `Tests run` / FAIL lines to stderr and exits 2, which hands the failure back to the agent. On success it exits 0 silently.

## Decisions
- **Whole suite, not one class:** the suite takes seconds and a Feature 2 edit can break Feature 1 or Feature 3 tests.
- **Filtered by path:** an edit to the MCP server or the docs does not start Maven.
- **Not a replacement for review:** the hook proves the tests pass, not that the tests are good. That is what `sabotage-check.md` and `ac-coverage.md` are for.
- **Risk:** a hook runs shell commands on every matching edit. It only calls `mvn test` in this repo and takes no network or secret input.
