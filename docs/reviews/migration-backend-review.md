# Review: migration backend phase (T-07, T-11, T-13 to T-20, T-12)

- Story: `modernization/target/task-backlog.md` rows T-11..T-20, `modernization/target/lld-specs/com-serviceforge*.md`, `modernization/specify/functional-requirements.md` (118 ACs, 1:1), `pipeline/decisions/migration-java21-react-decisions.md`
- Base: tag `legacy-frozen-v1` (2c01b4b). Head: `783e44c` on `migration/java21-react`. Date: 2026-12-14.
- Checklist: `.claude/rules/review-checklist-rule.md`
- Scope: `git diff legacy-frozen-v1 -- backend parity pipeline/decisions modernization/status.md`.
- Evidence run: `mvn -q -B test` in `backend/` on JDK 21.0.13 gave 129 run, 0 failures, 0 errors, 0 skipped (127 baseline + 2 new). No port was used.

Note on mapping: the checklist is written for a feature (ACs, stock, notes). For a behaviour-preserving migration, "AC" means the legacy AC ids named in each backlog row, and "the spec" is the backlog row plus its LLD.

## Answers to the six questions

1. **T-14 to T-19 verification-only commits.** They are honest for T-14, T-16, T-17, T-18, T-19. `git diff legacy-frozen-v1 HEAD --stat` over `backend/src/main/java/com/serviceforge/{service,controller,data,dto}` and `ServiceForgeApplication.java` is empty, so "no code change" is true, and the named baseline tests are in the 129 passing. T-15 is not fully met: its criterion "dead members X2 to X6 are not carried" is not true for X6. `DispatchController.java:31` (`private final MockDataStore dataStore;`) and `:38` (`this.dataStore = dataStore;`) are still there, and the field is never read (it is the only use of `dataStore` in the file). Keeping the 4-arg constructor is justified: five baseline tests call `new DispatchController(store, ...)` (`Feature2ReservationApiTest.java:78`, `Feature4LowStockApiTest.java:49,278`, `Feature5DispatcherJobBoardApiTest.java:30`, `ReleaseReservationTest.java:48`). Keeping the field is not justified by that reason. `lld-specs/com-serviceforge-controller.md:39` says that if tests need the constructor, "the constructor parameter list stays and the field is dropped". So the field removal was required and skipped. The deviation is recorded only as a clause in `modernization/status.md` (T-11 and T-15 lines), not in `pipeline/decisions/`. Partly defensible (constructor), partly a skipped change (field), and under-recorded.
2. **Baseline tests altered?** No. `git diff legacy-frozen-v1 HEAD --stat -- backend/src/test` lists exactly one file, the added `ConcurrentBookingCharacterisationTest.java` (112 insertions, no deletions or modifications). Satisfies T-19 and the T-12 "outside the baseline" condition.
3. **T-12 test.** It is a genuine characterisation. It uses only legacy-present API (`MockDataStore.seed`, the overridable `getJobsForTechnician`, `TechnicianAvailabilityService.bookJob`). `bookJob` calls `getJobsForTechnician` once, then `nextJobId`/`save` with no lock (`TechnicianAvailabilityService.java:68-88`; `MockDataStore.java:90-93`), which is the ADR-007 behaviour. It asserts the legacy outcome (both succeed, 2 same-window rows, 4 stored) and has a sequential control. No production change. Flakiness is low but not zero, see Q3 detail under Findings F-4 and F-5. I could not independently re-run it on the legacy tag (that needs a worktree, which writes files); the claim "passes on legacy-frozen-v1" is plausible by reading but unverified.
4. **X2-X5 and cors removal change observable behaviour?** No. `Technician` serialises through getters only (`getId/getName/getRegion`); the setters were mutators with no caller and `Technician` is never a request body. Making `name` and `region` final is a side effect of removing the setters; JSON is unchanged. `Part` 3-arg and `PartReservation` 4-arg constructors have no caller left in `backend/src` (production uses the 4-arg `Part` at `MockDataStore.java:49-53` and the 8-arg `PartReservation` at `PartService.java:125,211`; the tests use the 4-arg `Part` only). Removing `serviceforge.cors.allowed-origin` is safe: grep finds no `@Value` or property read in `backend/src`, `mcp-server/src`, `frontend/src`; CORS is the literal in `ServiceForgeApplication.java:17`. The parity capture covers the 2 CORS requests. The final-fields change is not mentioned in status.md T-14 ("unchanged apart from T-11 deletions"), which is minor.
5. **Secrets or PII.** None found. A pattern search of `parity/captures/legacy-capture.json`, `parity/*.mjs`, `parity/*.json` for password, secret, token, key, authorization, emails, phone numbers, AKIA, private-key and `ghp_` markers returned nothing. The only personal-looking values are seed technician names (fictional, also in legacy) and `user` values `api` and `parity`. The commit author is a GitHub noreply address.
6. **status.md claims vs evidence.** All verifiable claims hold (T-11, T-13 to T-19, 129 = 127 + 2). Unverifiable from the repo alone: T-20 ("74 recorded, 0 unexplained diffs", needs live ports), the T-12 "passes on legacy tag via worktree", and T-10 "5/5 parity tests". Two claims overreach: T-11 says "Closes A-10" / `ac=T-AC-5` while "X1 (mcp-server) not touched per instruction", so the backlog requirement to search X1 to X7 was met only for the backend; and T-15 lists "X6 kept" under a task whose acceptance says X6 is not carried (see Q1). The T-08 commit title says "163 baseline tests" (127 JUnit + 36 node), consistent with its body.

## 1. AC verification

| ID | Verdict | Evidence | Note |
|---|---|---|---|
| AC-1.1 | Pass | T-14..T-18 target code paths are the unchanged legacy files (empty diff for service, controller, data, dto); `pom.xml:10,21` (Boot 3.5.16, Java 21) | Behaviour-preserving, so the code path is the legacy path. |
| AC-1.2 | Pass | 129 tests pass; baseline cited per row: `r28_`, `r31_`, `r19_`, `ecA_`, `r29_`, `TechnicianAvailabilityServiceTest`, `Feature5DispatcherJobBoardApiTest` | Not copied from status.md; I ran the suite. |
| AC-1.3 | Fail | T-15: "dead members X2 to X6 are not carried"; `DispatchController.java:31,38` still carries X6 | Required removal not done; only the constructor shape had a valid reason. |
| AC-1.4 | Needs Human Decision | `migration-java21-react-decisions.md` T-05: gates PENDING; backlog "gate" rows are for a person | No signed gate; the T-20 result (zero diffs) is only in status.md and a live run I cannot reproduce. |
| AC-1.5 | Fail | X6 deviation from backlog T-15 and LLD controller:39 appears only in `status.md`, not in `pipeline/decisions/` | Record it in decisions (or remove the field). |

## 2. Quality audit

| ID | Verdict | Evidence | Note |
|---|---|---|---|
| QA-2.1 | Pass | New test uses no injection; no `@Autowired` in the diff | |
| QA-2.2 | Pass | No controller change | |
| QA-2.3 | Pass | New files are `parity/*` (T-09, T-10) and the T-12 test; no new endpoint | |
| QA-2.4 | Fail | `DispatchController.java:31,38` unused field (the thing T-15 meant to remove). The new test has an unused-looking empty `catch` branch with only a comment (`ConcurrentBookingCharacterisationTest.java:46-48`, intentional) | The field is the Fail. The catch is acceptable, listed for transparency. |
| QA-2.5 | Pass | `PartService` lock untouched; the T-12 test deliberately exercises the unlocked booking path (ADR-007, owner said replicate) | The unguarded read-modify-write is legacy and an owner decision, not new. |

## 3. Security

| ID | Verdict | Evidence | Note |
|---|---|---|---|
| SEC-3.1 | Needs Human Decision | `.claude/hook-logs/secrets-scan.log` has CLEAN entries only for `parity/run.mjs`, `parity/parity.test.mjs`, `pipeline/decisions/migration-java21-react-decisions.md` and two `modernization/status.md` writes. No entry for `backend/pom.xml`, the three model files, `application.properties`, the T-12 test, `parity/record.mjs`, `parity/requests.json`, `parity/package.json`, `parity/captures/legacy-capture.json`; no BLOCKED lines | Missing entries (probably edits made through a path the hook did not see, or the log is gitignored: `.gitignore:15`). I did not re-run the scan, per the agent rules. |
| SEC-3.2 | Pass | No request-derived query, shell or path in the diff | |
| SEC-3.3 | Pass | No new request handling | |
| SEC-3.4 | Pass | Controllers unchanged; `r29_...ApiErrorBody` passes | |
| SEC-3.5 | Pass | No `getNotes()` change in `service/` (service dir diff empty) | |
| SEC-3.6 | Pass | `mcp-server` not in this diff | |
| SEC-3.7 | Pass | Pattern search of capture, parity scripts and diff found no credential or PII (see Q5) | |

## 4. Compliance

| ID | Verdict | Evidence | Note |
|---|---|---|---|
| CMP-4.1 | Pass | No reservation or critic code changed; `TechnicianAvailabilityService` unchanged | |
| CMP-4.2 | Pass | Injection test is part of the 127 baseline, unaltered and passing | |
| CMP-4.3 | Pass | `pom.xml` diff changes versions only (parent 3.5.16, `java.version` 21); no new dependency; no-database decision recorded at `migration-java21-react-decisions.md` "No database (ADR-005)" | |
| CMP-4.4 | Fail | `git diff legacy-frozen-v1 -- Technician.java` is non-empty (`Technician` is a Feature-1 model; setters removed, fields made `final`). `Job`, `JobStatus`, `BookJobRequest`, `TechnicianAvailabilityService`, `JobController` are unchanged | Strict reading of CMP-4.4 lists only five files and `Technician` is not one of them, so this is a Fail only against the spirit of "Feature 1 contract unchanged". Marked Fail here because the change is a recorded owner-intended removal; a human should confirm CMP-4.4 does not apply to dead-code removal (see Findings F-3). |

## 5. Design alignment

| ID | Verdict | Evidence | Note |
|---|---|---|---|
| DES-5.1 | Fail | LLD `com-serviceforge-controller.md:39` says drop the X6 field; code keeps it (`DispatchController.java:31`) | Deviation not a recorded decision. |
| DES-5.2 | Pass | Nothing out of scope implemented; ADR-007/008/012 replicated (no lock, no auth, text unchanged) | |
| DES-5.3 | Pass | No new package; `parity/` is a top-level tool dir named in the backlog | |
| DES-5.4 | Pass | `ReservationController`, `PartService` unchanged; `ReleaseReservationTest` passes | |

## Findings

- **F-1 (AC-1.3, QA-2.4, DES-5.1, AC-1.5; Fail).** `backend/src/main/java/com/serviceforge/controller/DispatchController.java:31` and `:38`. X6 field is dead and not removed, against T-15 and `lld-specs/com-serviceforge-controller.md:39`. Smallest fix: delete the field and its assignment, keep the 4-arg constructor parameter (and ignore it) so the five baseline tests compile, then record in `pipeline/decisions/` that the constructor shape is kept for test seams. Alternative: leave the code and record X6 as an accepted deviation in decisions and correct the T-15 status line. Either way the record belongs in `pipeline/decisions/`, not only `modernization/status.md`.
- **F-2 (SEC-3.1; Needs Human Decision).** `.claude/hook-logs/secrets-scan.log` has no CLEAN line for most changed files (list in section 3). Smallest fix: owner confirms the hook coverage or re-saves those files through the hooked path; reviewers must not re-run the scan.
- **F-3 (CMP-4.4; Needs Human Decision, marked Fail above).** `backend/src/main/java/com/serviceforge/model/Technician.java:5-6,22-26` setters removed and fields final. Behaviour identical, but the checklist says Feature 1 contract unchanged. The owner (person who signs gates) should confirm that dead-code removal (X2, X3, approved in backlog T-11) is not a CMP-4.4 breach. If so, this item flips to Pass.
- **F-4 (low risk, T-12 flakiness). ** `ConcurrentBookingCharacterisationTest.java:45` `barrier.await(3, SECONDS)`: if the second pool thread starts more than 3 s late (very loaded CI), the first caller books alone, the second sees a conflict and `a.get`/`b.get` ends with an `IllegalStateException`, so the test fails. Also `at(12)` is re-evaluated from `LocalDateTime.now()` (`:55-57`, used at `:84,85,97`), so a run across midnight compares against a different date than the seed. Smallest fix: compute the window once (a `static` or a local `LocalDateTime start`) and raise the barrier timeout.
- **F-5 (low risk).** After the barrier both threads call `MockDataStore.save`, which is `ArrayList.add` with no synchronisation (`MockDataStore.java:25,90-93`). In the real race the two adds can, very rarely, lose an element or throw, which would fail `assertEquals(4, stored.size())`. This is also the legacy behaviour the test characterises, but the assertion is exact. Consider noting it in the test Javadoc; no production change.
- **F-6 (status.md).** `modernization/status.md` T-11 line: "X1 (mcp-server) not touched per instruction" while closing A-10 / T-AC-5. T-AC-5 requires a search for X1 to X7; only the backend part is evidenced. Record the owner's instruction in `pipeline/decisions/` or amend the claim. T-20, T-12-on-legacy and T-10 "5/5" cannot be re-checked from git alone.
- **F-7 (minor, T-14 line).** status.md says model classes are "legacy sources unchanged apart from T-11 deletions"; `Technician` fields also became `final` (`Technician.java:5-6`). No behaviour change; wording only.

Not findings: `Part.java`, `PartReservation.java` constructor removals (no caller; JSON unchanged), `application.properties` property removal (no reader), `pom.xml` version bumps (recorded in decisions, 129 tests pass).

## Recommendation: No-Ship

- Does not work: nothing found. 129 of 129 tests pass on JDK 21, the baseline tests are unaltered, service, controller, data and dto code is byte-identical to legacy, and the removed members change no JSON or constructor use.
- Should not ship this way: F-1 is a real Fail. T-15 required X6 to be dropped and the code keeps the dead field; the constructor retention is a valid reason, the field retention is not, and the deviation is not in `pipeline/decisions/` (AC-1.5, DES-5.1, QA-2.4).
- Ship only after the owner decides: F-2 (secrets-scan log coverage for most changed files) and F-3 (whether the `Technician` dead-code removal is a CMP-4.4 breach). If F-1 is fixed or recorded as an accepted deviation in `pipeline/decisions/`, and F-2 and F-3 are resolved by the owner, this changes to Ship.
