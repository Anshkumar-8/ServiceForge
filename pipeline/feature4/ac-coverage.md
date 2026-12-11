# Feature 4 AC coverage (L1-L14)

Tests: `backend/src/test/java/com/serviceforge/controller/Feature4LowStockApiTest.java` (API, 24 tests) and `backend/src/test/java/com/serviceforge/service/Feature4LowStockServiceTest.java` (service, 4 tests). All 28 pass; full suite 120/120 (`test-run.txt`).

| AC | Test(s) | Notes |
|---|---|---|
| L1 | `l1_threshold3ReturnsThreePartsInOrderWithFullRowShape`; service `l1_l5_serviceOrderIsAvailableThenId` | order, 3 rows, all 6 fields, exactly 6 keys |
| L2 | `l2_boundaryIsInclusive` | threshold 3 includes CTR-24V, excludes FLT-16; threshold 2 drops CTR-24V |
| L3 | `l3_comparesAvailableNotOnHand` | reserve 9 of CAP-40UF; listed at 1 with onHand 10 / available 1; absent at 0 |
| L4 | `l4_thresholdZeroReturnsOnlyThermostat` | |
| L5 | `l5_threshold1000ReturnsAllFiveAscendingByAvailable`; service `l1_l5_serviceOrderIsAvailableThenId` | |
| L6 | `l6_tieOnAvailableSortsByLowerId` | FLT-16 x4 ties CMP-CLUTCH at 1; id 4 before id 5 |
| L7 | `l7_releaseRemovesPartFromListWithoutRestart` | real `DELETE /api/reservations/{id}` |
| L8 | `l8_cancelledJobStopsCountingAgainstAvailable` | job set CANCELLED directly on the store |
| L9 | `l9_releasedAndRejectedDoNotCountHeldAndConfirmedDo` | HELD counts, RELEASED does not, REJECTED (critic rejects) does not, CONFIRMED counts |
| L10 | `l10_missingThresholdIs400ApiError`, `l10_nonNumericDecimalEmptyNegativeOverflowAre400ApiError` (abc, 1.5, empty, -1, 99999999999), `l10_repeatedParameterIs400ApiError`, `l10_400BodyDoesNotEchoTheInput`, `l10_badRequestChangesNothing`; service `l10_serviceRejectsNegativeThresholdWithInvalidBookingException`, `l10_negativeBackstopChangesNothing` | body is `{message}` only (no Spring `status/error/path`), message contains "threshold", input not echoed |
| L11 | `l11_plusThreeEncodedIs400` (`%2B3`), `l11_plusThreeAsRawParamIs400` (`.param`), `l11_encodedSpaceBeforeDigitIs400` (`%203`), `l11_minusZeroIs400`, `l11_doubleZeroIs200AndBehavesAsZero` | pins decision D2: `+3` 400, `-0` 400, `00` 200 as 0 |
| L12 | `l12_noMatchIs200EmptyArrayNot404` (HTTP, MockMvc, `MockDataStore` subclass overriding `getAllParts()` with ids 1-3); service `l12_serviceReturnsEmptyListWhenAllPartsAboveThreshold` | body is exactly `[]` |
| L13 | `l13_repeatedCallsLeaveStockAndReservationsUnchanged`, `l13_postPutDeleteOnLowStockAreRejectedAndChangeNothing` | POST/PUT/DELETE give 405 or 404 (status only, per decision D6) |
| L14 | `l14_existingPartRoutesKeepBodiesAndStatuses` plus the unchanged Feature 1, 2, 3 suites in the full run | existing test files were not edited; 92 pre-existing tests still pass |

Extra cross-check (not an AC): `bypass_injectionTextInReservationNotesDoesNotChangeTheList` (Feature 2 notes guardrail; injection text in notes does not alter the list).

## Gaps

None. Every L1-L14 has a passing test. Limits worth knowing:

- L14 "unchanged" for Features 1-3 is shown by their existing tests still passing, not by new tests.
- L13 405/404 checks status only (the standalone MockMvc has no Spring default body); D6 accepts that.
- L8 and D4: the L12 subclass store works for the list query only (not the sku route).
- Concurrency snapshot under `lock` (spec edge case) has no test; no AC L1-L14 requires one.
