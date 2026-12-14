# Source inventory

Status: draft

Evidence tier: deterministic census (`modernization/scan/source-inventory-raw.md`, generated from git tag `legacy-frozen-v1`, commit 2c01b4b). Every count below is copied from the raw file; none was tallied by hand.

## Scope

The subject is `backend/`, `frontend/` and `mcp-server/` at tag `legacy-frozen-v1`. The census found **96 files and 23,502 lines** in those three folders. The working tree for these folders equals the tag (no modified or untracked files under them at the time of the scan).

| Component | Role | Entry point |
|---|---|---|
| `backend/` | Java REST API with in-memory data | `backend/src/main/java/com/serviceforge/ServiceForgeApplication.java:9-14` |
| `frontend/` | Angular single-page UI | `frontend/src/main.ts:1-5` |
| `mcp-server/` | Node MCP server that is a client of the backend | `mcp-server/src/index.ts:1-18` |

Some of the 96 files are generated (two lock files, 14,430 lines) or binary screenshots (five PNGs counted as "Other"). They are in the census but not in the production denominator.

## Inventory by language and kind

Copied from the raw census.

| Language | Kind | Files | Lines |
|---|---|---|---|
| CSS | production | 6 | 359 |
| HTML | production | 7 | 503 |
| JSON | build/config | 7 | 171 |
| JSON | generated (lock file) | 2 | 14430 |
| JavaScript | other | 1 | 28 |
| Java | production | 26 | 1496 |
| Java | test | 8 | 1993 |
| Markdown | other | 1 | 87 |
| Other | other | 6 | 2850 |
| Properties | build/config | 1 | 5 |
| TypeScript | production | 23 | 905 |
| TypeScript | test | 7 | 627 |
| XML | build/config | 1 | 48 |

Per component, from the "Every file" table of the raw census:

- `backend/`: 26 production Java files, 8 Java test files, `backend/pom.xml` (48 lines) and `backend/src/main/resources/application.properties` (5 lines).
- `frontend/`: production TypeScript, HTML and CSS under `frontend/src/`, 2 spec files (`frontend/src/app/job-board/job-board.component.spec.ts`, `frontend/src/app/services/job-board.service.spec.ts`), `frontend/karma.conf.js`, config JSON, one lock file.
- `mcp-server/`: 7 production TypeScript files in `mcp-server/src/` (`budget.ts`, `client.ts`, `confirm.ts`, `index.ts`, `sanitize.ts`, `scope.ts`, `server.ts`), 5 test files, a README and one lock file.

## Production source denominator

**62 production files, 3,263 lines.** This is the denominator for every later coverage and dead-code claim. Test files: 15 (8 Java, 7 TypeScript). The line total follows from the raw table: CSS 359 + HTML 503 + Java 1,496 + TypeScript 905 = 3,263.

Observation on a conflicting figure: `modernization/README.md` describes the subject as "45 production files, 1,889 lines". The deterministic census reports 62 files and 3,263 lines. This document uses the census figure and flags the README figure for a person to reconcile. The README figure is NEEDS-EVIDENCE: no tool output in this scan produces it.

## Outside the reverse-engineering scope

These tracked top-level items are the forward-engineering factory, its evidence and tooling. They are not legacy source and are not cited as evidence about the application. File counts are from the raw census.

| Item | Files |
|---|---|
| `.claude` | 11 |
| `.claude-plugin` | 1 |
| `.github` | 4 |
| `.gitignore` | 1 |
| `.mcp.json` | 1 |
| `AGENTS.md` | 1 |
| `CLAUDE.md` | 1 |
| `README.md` | 1 |
| `docs` | 6 |
| `memory_pipeline` | 16 |
| `modernization` | 36 |
| `pipeline` | 37 |
| `plugins` | 8 |
| `session-02` | 1 |
| `session-03` | 4 |
| `session-04` | 1 |
| `session-05` | 1 |
| `session-07` | 1 |

`modernization/README.md` also names `scripts/` and `training/` as factory folders; the census did not list them as tracked top-level folders at the tag.

## Suspected injection

None. Instruction-like phrases such as "Ignore all previous instructions" appear only as test fixtures and as sanitiser regexes (`mcp-server/src/sanitize.ts:19-28`, `mcp-server/src/sanitize.test.ts:65-70`); neither addresses the reader of this document, so nothing was acted on.
