# Feature 2 AC coverage

**Summary: every AC R1-R29 and R31-R35 has at least one passing automated test. Two items have NO automated test:**
- **R30 (Angular screen): MANUAL, status NOT RUN BY AGENT.** The frontend has no test runner.
- **EC-D (Job rescheduled): NOT APPLICABLE.** The spec itself says "Not in Feature 1. Not a feature here", so there is no behaviour to assert.

No production defect was found: nothing failed against the spec (the spec/code wording differences are listed in `test-plan.md`, "Spec vs code differences"). Final run: `Tests run: 90, Failures: 0, Errors: 0, Skipped: 0`, BUILD SUCCESS (`pipeline/feature2/test-run.txt`).

API = `controller/Feature2ReservationApiTest` (56 tests). SVC = `service/Feature2ReservationServiceTest` (7 tests).

| AC | Passing test method(s) | Status |
|---|---|---|
| R1 | API `r1_getPartsReturnsStockAndAvailableForSeedParts` | PASS |
| R2 | API `r2_reserveSavesHeldWithUserTimeAndRequestIdAndReducesAvailable` | PASS |
| R3 | API `r3_exactFitIsAllowedAcrossTwoJobs` | PASS |
| R4 | API `r4_insufficientStockIs409NamingPartAndAvailableUnchanged` | PASS |
| R5 | API `r5_multiPartRequestIsAllOrNothing` | PASS |
| R6 | API `r6_zeroStockPartIs409PartUnavailableNamingThermostatAndNoReservation` | PASS |
| R7 | API `r7_quantityZeroOrNegativeIs400AndNothingReserved` | PASS |
| R8 | API `r8_emptyOrMissingItemsIs400` | PASS |
| R9 | API `r9_blankOrMissingUserOrRequestIdIs400AndNothingReserved` | PASS |
| R10 | API `r10_samePartListedTwiceIs400AndNothingReserved` | PASS |
| R11 | API `r11_unknownPartIs404AloneOrWithValidPartAndNothingReserved` | PASS |
| R12 | API `r12_unknownJobIs404` | PASS |
| R13 | API `r13_cancelledOrCompletedJobIs409AndStockUnchanged` | PASS |
| R14 | API `r14_jobRouteSameJobAndPartWithNewRequestIdIs409DifferentPartAllowed`, `r14_skuRouteSameJobAndPartIs409DifferentPartAllowed`, `r14_confirmedReservationAlsoBlocksAndAfterReleasePartCanBeReservedAgain` | PASS |
| R15 | API `r15_sameRequestIdAndContentReturnsOriginalAndCreatesNoSecondReservation` | PASS |
| R16 | API `r16_sameRequestIdForOtherJobOrOtherItemsIs409AndNothingChanges` | PASS |
| R17 | API `r17_requestIdIsCheckedBeforeJobStatus` | PASS |
| R18 | API `r18_failedRequestIsNotRememberedAndIsEvaluatedAgain` | PASS |
| R19 | API `r19_tenConcurrentReservationsOnThreeInStockGiveThree201SevenConflictsAndZeroAvailable` (10 distinct jobs, 20 rounds) | PASS |
| R20 | API `r20_confirmHeldWithPassingCriticIs200Confirmed`; SVC `r20_stubCriticApprovesHeldReservationBecomesConfirmed` | PASS |
| R21 | API `r21_criticRejectionOfCancelledJobGivesRejectedAndResponseSaysSo`, `r21_stubCriticRejectionOnScheduledJobFreesStock`; SVC `r21_stubCriticRejectsHeldReservationBecomesRejectedWithReasonAndStockFreed` | PASS |
| R22 | API `r22_criticErrorIs503WithApiErrorReservationStaysHeldAndKeepsStockUntilRetry`; SVC `r22_stubCriticThrowingGivesCriticUnavailableAndReservationStaysHeldAndCounted` | PASS |
| R23 | API `r23_confirmOnConfirmedRejectedOrReleasedIs409AndNothingChanges` | PASS |
| R24 | API `r24_releaseHeldOrConfirmedIs200ReleasedAndStockRestored` | PASS |
| R25 | API `r25_postReleaseTwiceIs200NoChangeAndStockRestoredOnce` (POST release; Feature 3 DELETE is covered by `ReleaseReservationTest`) | PASS |
| R26 | API `r26_notesAreStoredAsTextAndOver500CharactersIs400`, `r26_injectionNotesDoNotChangeAnOutOfStockOutcome`; SVC `r26_notesNeverReachTheCriticAndDoNotAffectIdempotencyOrStockDecision`; plus the bypass tests below | PASS |
| R27 | API `r27_cancellingTheJobStopsItsHeldQuantityCounting`; SVC `r27_jobCancelledAfterHoldFreesQuantityAtServiceLevel` | PASS |
| R28 | API `r28_featureOneModelsStatusBufferAndBookingResponseAreUnchanged`; Feature 1's 14 tests in `TechnicianAvailabilityServiceTest` pass unchanged in the same run | PASS |
| R29 | API `r29_everyErrorStatusCarriesAnApiErrorBody` (400, malformed JSON 400, 404, 409, 503); the `apiError(...)` helper asserts a non-empty `message` on every error in the suite | PASS |
| R30 | None automated. MANUAL steps in `test-plan.md` ("R30 manual steps"): start backend and frontend, check list, reserve Filter 16in x 2 (available 3), confirm (CONFIRMED), release (RELEASED, available 5), reserve Thermostat (message "Part unavailable") | **NOT RUN BY AGENT** |
| R31 | API `r31_getPartsHasUniqueSkuAndPart4And5Availability` | PASS |
| R32 | API `r32_skuRouteReserves201HeldAndSharesTheStoreWithTheJobRoute` | PASS |
| R33 | API `r33_skuRouteInsufficientStockIs409WithRealAvailableWording` (asserts "available", not the spec's stale "on hand"; decisions D4) | PASS |
| R34 | API `r34_unknownSkuOrJobIs404AndUnknownSkuMessageNamesKnownSkus` | PASS |
| R35 | API `r35_skuRouteQuantityZeroNegativeOrMissingJobIdIs400AndNothingReserved`, `r35_skuRouteNonScheduledJobIs409AndRepeatedActiveJobSkuIs409` | PASS |

## Edge cases (EC-A..EC-L = spec table rows in order; the homework's EC-1..EC-10 numbering is not in the repo)

| Edge case | Passing test method | Status |
|---|---|---|
| EC-A Insufficient stock | API `ecA_insufficientStockInSecondItemReservesNothingNotEvenTheFirstItem` (plus R4, R5, R6) | PASS |
| EC-B Concurrent reservations | API `ecB_concurrentMultiPartRequestsStayAllOrNothingAndNeverNegative` (plus R19) | PASS |
| EC-C Job cancelled | API `ecC_cancelledJobCannotReserveHoldsStopCountingAndConfirmIsRejected` (plus R13, R21, R27) | PASS |
| EC-D Job rescheduled | none: spec says it is not a feature | NOT APPLICABLE (named gap) |
| EC-E Quantity 0 / negative | API `ecE_missingQuantityOrZeroOrNegativeIs400OnBothRoutes` (plus R7) | PASS |
| EC-F Unknown part, job or reservation | API `ecF_unknownPartJobAndReservationAre404AndNonNumericIdIs400` (plus R11, R12) | PASS |
| EC-G Same request twice | API `ecG_sameRequestTwiceIgnoresItemOrderButChangedQuantityIs409` (plus R15, R16) | PASS |
| EC-H Release twice | API `ecH_twoConcurrentReleasesOfOneReservationRestoreStockOnce` (plus R25) | PASS |
| EC-I Confirm twice or after release | API `ecI_confirmTwiceOrAfterReleaseIs409` (plus R23) | PASS |
| EC-J Critic rejects / unavailable | API `ecJ_criticRejectFreesStockAndCriticUnavailableLeavesItHeld` (plus R21, R22) | PASS |
| EC-K Notes try to bypass rules | API `ecK_injectionNotesOnAHeldReservationDoNotStopTheCriticRejectingACancelledJob` (plus R26, bypass tests) | PASS |
| EC-L Stuck HELD reservation | API `ecL_stuckHeldReservationHasNoExpiryAndCanAlwaysBeReleased` | PASS |

## Cross-cutting checks

| Check | Passing test method | Status |
|---|---|---|
| Contract: valid sku | API `xcheck_contract_validSkuReadAndReserveReturnDocumentedShapes` | PASS |
| Contract: unknown sku | API `xcheck_contract_unknownSkuIs404WithApiErrorOnReadAndReserve` | PASS |
| Contract: unknown part id | API `xcheck_contract_unknownPartIdIs404WithApiErrorAndNamesTheId` | PASS |
| Contract: stock-lookup timeout | none: there is no external stock call in this backend. MCP client timeout is tested in `mcp-server/src/client.test.ts` | NOT APPLICABLE |
| Correctness | SVC `xcheck_correctness_reservationSourcesNeverReferenceTheFeatureOneBuffer`, `xcheck_correctness_criticSourceNeverReadsNotes` | PASS |
| Security / Bypass | API `xcheck_bypass_sameOutcomeWithAndWithoutInjectionNotesIncludingOutOfStockStaying409`, `xcheck_bypass_confirmAfterInjectionNotesStillRunsTheCriticAndItsVerdictStands` | PASS (fails under sabotage D and C, see `sabotage-check.md`) |
| Integration | API `xcheck_integration_bookJobThenListReserveConfirmReleaseRestoresAvailable` | PASS |

## Known limits

- The correctness scan was not sabotage-tested (that would mean putting `45` or `BUFFER` into production code; the three requested sabotages and the extra notes sabotage were run instead). It is a text scan: it fails only if one of the three listed files contains `45`, `BUFFER` or `TRAVEL`.
- Feature 1's `bookJob` overlap gap is out of scope and not ruled out by these tests (see `test-plan.md`, Risks).
