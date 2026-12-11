# Design review: Feature 4 - Low-stock parts list

Reviewed: `pipeline/design/feature-4-adr.md` against `pipeline/features/feature-4-low-stock-list.md`, `pipeline/rules/*`, `pipeline/decisions/*` and the backend code (`PartService`, `MockDataStore`, `Part`, `DispatchController`, `ReservationController`, `ApiError`, existing tests, `backend/pom.xml`).
This review does not approve the design. A human approves.

## Verification of the five points you asked about

| # | Claim | Result | Evidence |
|---|---|---|---|
| a | `Part` has no setters; `MockDataStore` cannot add or change parts; L12 needs a store subclass; `PartService` can be built that way | TRUE, with one note | `Part.java`: all four fields are `final`, no setters. `MockDataStore.java`: `parts` is a private list, filled only in `seed()`; there is no `addPart`. `getAllParts()` is public and not final, the class has an implicit public no-arg constructor, and it is not final. `PartService(MockDataStore)` (line 48) just calls `this(dataStore, new DefaultReservationCritic(dataStore))`, and `row()`/`availableOf()` reach parts only through `dataStore.getAllParts()` and jobs through `dataStore.findJob()`. So an anonymous subclass overriding `getAllParts()` works. Existing tests already do `new MockDataStore()` then build `PartService` (`ReleaseReservationTest` line 43-47). Note: `findPartBySku` and `findPart` read the private field, not `getAllParts()`, so they would not see the overridden parts. That is fine for the list query, but a subclass store must not be reused for a sku route test. |
| b | `row(part)` is private, calls `availableOf()`, returns key `available` as an int | TRUE | `PartService.java` lines 316-325: private, `m.put("available", availableOf(part))`. `availableOf` returns `int`, so the map holds an `Integer`; `(Integer) m.get("available")` is a safe cast today. The coupling is by string key and boxed type, and it would break at run time (not compile time) if a later change put a `long` or a different key there. L1 and L5 would catch it. |
| c | A literal `@GetMapping("/api/parts/low-stock")` wins over `/api/parts/{sku}` and does not collide with `getPart` | TRUE (reasoned, not run) | `pom.xml` parent is Spring Boot 3.2.5, so Spring Framework 6.1. Both the PathPattern and the older Ant matcher rank a pattern with no variables above one with `{sku}`. `getPart` (DispatchController line 71) is a different method with a different name, so a new method just needs a distinct name. `/api/parts/{sku}/reservations` has an extra segment, so there is no overlap. No `@ControllerAdvice` or other `/api/parts/...` mapping exists (grep). The ADR asserts the precedence but nobody has run it; L1 and L14 are the proof, which is sufficient. |
| d | Parsing rule (digits only; `+3`, `-0` rejected; `00` accepted) against L10/L11 | CONSISTENT, with two test-validity findings (see C2, C3) | L11 explicitly allows either 200 or 400 per form as long as the choice is pinned, so the rule satisfies L11. L10 cases all fail `[0-9]+` or overflow `parseInt`, so they all reach our `ApiError`. `[0-9]` (not `\d` with flags) is ASCII only. A trailing newline does not slip through `matches()`. `Integer.parseInt` does accept Unicode digits and `+`, so the ADR is right to avoid bare `parseInt`. |
| e | Nothing touches Feature 1, 2 or 3 behaviour | TRUE as designed | The change is one new method in `PartService` and one new mapping in `DispatchController`. `availableOf`, `row`, models, `ReservationController` and MCP/frontend are untouched. The new method takes the same `lock` and writes nothing. The only residual risk is accidental edits while adding the method; L14 plus the existing tests cover that. |

## ASK

1. Does the design meet the need? Yes. It reuses `row()`/`availableOf()`, so there is one availability formula (Feature 2 D3), and it returns the Feature 2 D1 row shape (A6). Order (available asc, id asc), inclusive boundary, and 200 `[]` for no match are all stated.
2. Is the key rule clear? Mostly. The key rule is "compare the threshold to derived `available`, never `quantityOnHand`". The ADR and the spec both state it. The `threshold` text rule is stated in the ADR but is stricter than the spec's own A4 wording (see C3).
3. No stock: a part with available 0 is included (A5); no match gives `[]`. A part whose reservations exceed on-hand (negative available) would be included for any threshold `>= 0`; that cannot happen through the API today (reserve checks stock), so I treat it as fine.
4. Bad input: missing, empty, `abc`, `1.5`, `-1`, overflow and repeated parameter all end at 400 `ApiError`. With `required = false` and a `String` parameter, a repeated `threshold=1&threshold=2` arrives as the text `1,2`, which fails the pattern, so that case is covered too (spec L10 does not list it; the ADR does).
5. Null part id: the sort uses `id` as tie-break. The `Part(String, String, int)` constructor leaves `id` null; a test-store subclass that uses it would hit a null in the comparator. Seed parts all have ids. See C6.

## CHALLENGE

Ranked by cost to fix later, highest first.

**C1. L12 is proven only at service level, not at the HTTP layer (medium cost).**
Evidence: ADR decision (3) says to pass the subclass to `new PartService(store)` and assert `[]`. Spec L12 says "200 with `[]`, not 404", and A8/S1 are about the HTTP contract. The existing pattern (`ReleaseReservationTest` lines 45-47) already builds `MockMvcBuilders.standaloneSetup(new DispatchController(store, new TechnicianAvailabilityService(store), parts))`, so the same subclass store can feed a MockMvc test at no extra cost.
Cost later: if the controller ever maps an empty list to 404, a service-only test misses it.
Proposed decision: L12 should be a MockMvc test using the subclass store (service test optional on top). Not a blocker for the ADR; a one-line change in Impact. Human decision not needed.

**C2. The `+3` test can pass for the wrong reason (medium cost).**
Evidence: in a query string a literal `+` decodes to a space. `get("/api/parts/low-stock?threshold=+3")` reaches the controller as `" 3"` (400 by the pattern, but not the form the test claims to pin). Only `%2B3`, or `.param("threshold", "+3")` (which skips URL decoding), delivers the real `+3`.
Cost later: the L11 pin would not pin what it says; a later switch to `parseInt` would not be caught if the test uses the raw `+`.
Proposed decision: ADR Impact should tell the tester to send `+3` as `%2B3` and also as `.param(...)`, and to add a separate case for the encoded space (`%203`, 400). Not a design change.

**C3. The digits-only rule is stricter than spec A4, and the ADR says "no conflict" (low cost now, higher if left implicit).**
Evidence: A4 says the value must be "a whole number >= 0" and lists only non-numeric, negative or out-of-range as 400. `+3` and `-0` are arguably whole numbers >= 0. L11 lets the developer choose, and OQ4 hands the choice over, so this is allowed. But the ADR header says "No conflict between the spec and any rule" while it narrows A4 in practice, and nothing in the spec text tells a caller that `+3` is refused.
Cost later: a caller (or the MCP server, which may be added later) sending `+3` or `-0` gets 400 with no documented reason; changing the rule later is a behaviour change.
Proposed decision: keep digits-only (simplest, no ambiguity), accept `00` as 0, and have the human confirm. The 400 message should say "threshold must be a whole number 0 or greater, digits only". NEEDS HUMAN DECISION (ADR question 1).

**C4. Trailing zeros and very long digit strings (low cost).**
Evidence: `[0-9]+` plus `Integer.parseInt` accepts `0000000000000000000000003` as 3, while `99999999999` is 400. This is consistent with "`00` accepted" but nobody has capped the length.
Cost later: negligible; it is a pure read with no storage of the value. Feature 2 caps stored text (`MAX_ID_TEXT_LENGTH`) only because the text is stored; here it is not stored or echoed unbounded unless the 400 message echoes the input.
Proposed decision: the 400 message should not echo the raw `threshold` value back (or should truncate it). Otherwise no change. Developer detail, no human decision.

**C5. Reading `available` back out of the row map (low cost).**
Evidence: ADR Assumption 3; `row()` returns `Map<String,Object>` (line 316). The cast is safe today.
Cost later: breaks at run time if `row` is ever refactored; L1/L5 would fail, so it is caught.
Proposed decision: accept the cast, or use the ADR's own alternative, a tiny private helper that returns part plus available from one `availableOf` call. Either keeps one formula. I prefer the helper only if it does not change `row()` itself (the ADR forbids touching `row`). Developer choice; no human decision.

**C6. Test-store subclass details (low cost).**
Evidence: `MockDataStore.getAllParts()` returns an unmodifiable view of the private list; an override returning `List.of(new Part(1L, ...))` is fine. Parts must have non-null ids (tie-break sort) and the override must not call `seed()` unless the test wants the standard jobs. `findPartBySku` is not overridden, so the sku route and `findPart(Long)` would not see these parts.
Proposed decision: add one sentence to the ADR Impact: subclass parts need ids, and the subclass store is used for L12 only.

**C7. Concurrency and repeat clicks (no problem found).**
Evidence: the new method runs under `lock`, as `listParts` does (lines 59-63). A reserve or release running at the same time is serialized against it. Job status changes made directly on the store (L8) are not under the lock; that is the existing Feature 2 D14 behaviour and not this feature's problem. Repeated calls are pure reads.

**C8. 405 body and trailing-slash 404 (low cost, accepted by the ADR).**
Evidence: Spring 6.1 does not match a trailing slash by default, so `/api/parts/low-stock/` is 404 (Spring default body); `POST /api/parts/low-stock` is 405 with Spring's default body. In `standaloneSetup` MockMvc the body is empty, so the unit test only sees the status. This matches L13, which allows 405 or 404 and checks only status and no state change.
Proposed decision: accept, as the ADR does. NEEDS HUMAN DECISION only to confirm (ADR question 2).

**C9. Service-level negative backstop is dead code from HTTP (low cost).**
Evidence: the controller pattern already rejects `-1`, so the `InvalidBookingException` in the service is reachable only by direct callers. `DispatchController` has no controller-level handler for `InvalidBookingException`; each method catches it locally (line 59, 86), so the new method must catch it too, or it would become a 500.
Proposed decision: keep the backstop (two lines, protects other callers), but require a service-level test for it and a try/catch in the new controller method. NEEDS HUMAN DECISION only as scope confirmation (ADR question 3).

**C10. Reserved route name (low cost).**
Evidence: A8 and ADR "Risk" cover that a future part with sku `low-stock` would be unreachable on `GET /api/parts/low-stock` and reachable nowhere via the sku route. Nothing in code prevents adding such a part. Matching is case sensitive, so `LOW-STOCK` would go to the sku route and 404 like any unknown sku.
Proposed decision: record "`low-stock` is a reserved sku" in `pipeline/decisions/feature-4-decisions.md` when the feature ships. NEEDS HUMAN DECISION (ADR question 4).

**Found elsewhere, not scope for this feature (separate issues)**
- I-1. `PartService.findPart` builds its 404 message by listing every sku, and `MockDataStore.getJobsForTechnician` etc. are not synchronized with `PartService.lock`; this is existing behaviour and unrelated here.
- I-2. `GET /api/parts/{sku}` in `DispatchController` catches only `IllegalArgumentException`; unrelated to this feature, no action.

## DECIDE

**Improve.** The design is sound and I found no point where it breaks Feature 1, 2 or 3 behaviour. I recommend these changes to the ADR before development; none changes the architecture:
1. L12 as a MockMvc test with the subclass store (C1), subclass parts with ids, used for L12 only (C6).
2. L11 test sends `+3` as `%2B3` and as `.param`, plus an encoded-space case (C2).
3. The 400 message names `threshold`, states the rule, and does not echo unbounded input (C3, C4).
4. The new controller method catches `InvalidBookingException` itself (C9).
5. Replace the header line "No conflict between the spec and any rule" with a note that the digits-only rule narrows A4, pending human confirmation (C3).

Human decision is needed for: ADR questions 1, 2, 3 and 4 (answered below). I could rank C1-C10 by cost and nothing was unrankable.

### Recommendations on the ADR's four open questions

1. **`+3` and `-0` are 400, `00` is 200 (OQ4/L11).** Recommend yes, keep digits-only. It is the simplest rule to state, to test and to keep stable, and L11 allows it. If the human would rather accept `+3`, the change is small, but it then needs an explicit sign rule. Also recommend the spec's A4 be reworded to say "digits only" so spec and ADR agree.
2. **405 with Spring's default body.** Recommend accept. L13 checks status and no state change only, and the other routes (for example `POST /api/parts`) behave the same today. Wrapping 405 in `ApiError` would need a handler that also affects other routes, which is outside this feature.
3. **Service-level negative check.** Recommend keep. It costs two lines and guards any direct caller (the service is public, and other tests call it directly). Require a service test so it is not dead code, and make sure the controller catches the exception.
4. **A3 (threshold required) and A8 (`low-stock` reserved).** Recommend confirm both. Required means "low" is never a hidden number (OQ1), and a default can be added later without breaking callers, while removing one cannot. Record `low-stock` as a reserved sku in the Feature 4 decisions file; no code enforces it.

## Unanswered questions for the human

1. Confirm digits-only (`+3` and `-0` are 400, `00` is 200), and agree that spec A4 should be reworded to match.
2. Confirm Spring's default body for 405 and trailing-slash 404 is acceptable.
3. Keep the service-level negative backstop, with its own service test?
4. Confirm A3 (threshold required, no default) and A8 (`low-stock` is a reserved sku).
5. Confirm OQ2 (no `reserved` field in rows) and OQ3 (no other sort order); the ADR does not address them and I found nothing in the code that contradicts the spec's assumed answers.
