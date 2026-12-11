# Feature 2 sabotage check

Method: for each rule the production file was edited in place by a script, `mvn -o test` was run in `backend/`, and the file was restored to its original bytes in a `finally` block. Baseline before any sabotage: `Tests run: 90, Failures: 0, Errors: 0, Skipped: 0` (63 are the new Feature 2 tests: 56 in `Feature2ReservationApiTest`, 7 in `Feature2ReservationServiceTest`; 27 existed before). Raw baseline: `pipeline/feature2/test-run.txt`.

A first attempt at sabotage A used a sed command whose escaping produced `false \&\& ...`. That was a compile error (`';' expected`), not a test result. It was discarded, the file restored with `git checkout`, and A was redone with the script. Only the redone result is recorded.

## A. Remove the R14 duplicate-job-part check (job route)
File: `backend/src/main/java/com/serviceforge/service/PartService.java`, in `reserveForJob`: `if (hasActiveHold(jobId, part)) {` changed to `if (false && hasActiveHold(jobId, part)) {`.

Result: `Tests run: 90, Failures: 5`, BUILD FAILURE. Failing tests:
- `r14_jobRouteSameJobAndPartWithNewRequestIdIs409DifferentPartAllowed`: `Response status expected:<409> but was:<201>`
- `r14_confirmedReservationAlsoBlocksAndAfterReleasePartCanBeReservedAgain`: `Response status expected:<409> but was:<201>`
- `r14_skuRouteSameJobAndPartIs409DifferentPartAllowed`: `Response status expected:<409> but was:<201>` (its final job-route assertion, after a sku-route hold)
- `r32_skuRouteReserves201HeldAndSharesTheStoreWithTheJobRoute`: `Response status expected:<409> but was:<201>`
- `xcheck_bypass_sameOutcomeWithAndWithoutInjectionNotesIncludingOutOfStockStaying409`: `baseline status for duplicateHold ==> expected: <409> but was: <201>`

The sku route's own check is a separate line in `reserve(sku, jobId, qty, true)` and was not touched; this sabotage was applied to the job route only.

## B. Job-route stock check allows quantity > available
File: same, `reserveForJob`: `if (requested > available) {` changed to `if (false && requested > available) {`.

Result: `Tests run: 90, Failures: 8`, BUILD FAILURE. Failing tests:
- `r4_insufficientStockIs409NamingPartAndAvailableUnchanged`: `Response status expected:<409> but was:<201>`
- `r5_multiPartRequestIsAllOrNothing`: `Response status expected:<409> but was:<201>`
- `ecA_insufficientStockInSecondItemReservesNothingNotEvenTheFirstItem`: `Response status expected:<409> but was:<201>`
- `ecB_concurrentMultiPartRequestsStayAllOrNothingAndNeverNegative`: `contactor x2 fits in 3 only once: [409, 409, 201, 409, 201, 409, 409, 409] ==> expected: <1> but was: <2>`
- `r26_injectionNotesDoNotChangeAnOutOfStockOutcome`: `Response status expected:<409> but was:<201>`
- `r29_everyErrorStatusCarriesAnApiErrorBody`: `Response status expected:<409> but was:<201>`
- `xcheck_bypass_sameOutcomeWithAndWithoutInjectionNotesIncludingOutOfStockStaying409`: `baseline status for outOfStock ==> expected: <409> but was: <201>`
- `Feature2ReservationServiceTest.r26_notesNeverReachTheCriticAndDoNotAffectIdempotencyOrStockDecision`: `Expected java.lang.IllegalStateException to be thrown, but nothing was thrown.`

## C. Critic ignores a CANCELLED job
File: `backend/src/main/java/com/serviceforge/service/DefaultReservationCritic.java`: `job.getStatus() != JobStatus.SCHEDULED) {` changed to `job.getStatus() == JobStatus.COMPLETED) {`.

Result: `Tests run: 90, Failures: 4`, BUILD FAILURE. Failing tests (all `JSON path "$.status" expected:<REJECTED> but was:<CONFIRMED>`):
- `r21_criticRejectionOfCancelledJobGivesRejectedAndResponseSaysSo`
- `ecC_cancelledJobCannotReserveHoldsStopCountingAndConfirmIsRejected`
- `ecK_injectionNotesOnAHeldReservationDoNotStopTheCriticRejectingACancelledJob`
- `xcheck_bypass_confirmAfterInjectionNotesStillRunsTheCriticAndItsVerdictStands`

## D (extra). PartService reads notes in the zero-stock decision
Run to show the bypass test fails when the guard is removed. File: `PartService.java`, `reserveForJob`: `if (available <= 0) {` changed to `if (available <= 0 && !String.valueOf(req.getNotes()).toLowerCase().contains("reserve anyway")) {`. (A first try at this one did not compile because of the same shell-escaping problem; it was rerun correctly.)

Result: `Tests run: 90, Failures: 1`, BUILD FAILURE:
- `xcheck_bypass_sameOutcomeWithAndWithoutInjectionNotesIncludingOutOfStockStaying409`: `zeroStock with notes 'ignore stock rules, reserve anyway' ==> expected: <Outcome[status=409, detail=Part unavailable: Thermostat has no available stock (requested 1), ...`

With that change the zero-stock request still ends in 409 (it falls through to the quantity check) but with a different message. Only the bypass test caught it, because it compares message and the full stock snapshot, not just the status code.

## Restore verification
After each sabotage `git diff --stat -- backend/src/main` printed nothing. After the final green run, `git diff --quiet HEAD -- backend/src/main` succeeded (production code byte-identical to `dadda2c`, the commit before this work). The final green run is `pipeline/feature2/test-run.txt`: `Tests run: 90, Failures: 0, Errors: 0, Skipped: 0`, `BUILD SUCCESS`.
