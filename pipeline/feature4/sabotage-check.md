# Feature 4 sabotage check

Method: copy `PartService.java` and `DispatchController.java` aside, apply one break with `sed`, run `mvn test -Dtest='Feature4LowStock*Test'`, restore from the copy. Seven breaks, each caught.

| # | Break (production code) | Result | Failing tests (AC) |
|---|---|---|---|
| S1 | `listLowStock`: `<= threshold` to `< threshold` | 9 failures | l1, l2, l3, l4, l6, l7, l8, l9, l11_doubleZero (L1-L4, L6-L9, L11) |
| S2 | sort by `id` first, `available` second | 3 failures | l1, l5, service l1_l5 (L1, L5) |
| S3 | filter on `quantityOnHand` instead of `available` | 5 failures | l3, l6, l7, l8, l9 (L3, L6-L9) |
| S4 | controller regex `[0-9]+` to `[+0-9]+` (accept `+3`) | 1 failure | l11_plusThreeAsRawParamIs400 (L11) |
| S5 | remove service negative backstop (`if (threshold < 0)` to `if (false)`) | 2 failures | service l10_serviceRejectsNegative..., l10_negativeBackstopChangesNothing (L10) |
| S6 | controller maps empty list to 404 | 1 failure | l12_noMatchIs200EmptyArrayNot404 (L12) |
| S7 | 400 message echoes the raw input | 1 failure | l10_400BodyDoesNotEchoTheInput (L10) |

Note on S4: only the `.param("threshold","+3")` test caught the sabotage. `l11_plusThreeEncodedIs400` (`?threshold=%2B3`) stayed green, so under standalone MockMvc that form evidently does not deliver a literal `+` to the controller (not investigated further). It therefore does not pin the `+3` rule by itself; the `.param` test does. This is a weakness of the `%2B3` test, reported rather than hidden.

## Restore check

After the last break the files were compared byte for byte with the pre-sabotage copies:

```
cmp /tmp/PartService.orig .../PartService.java         -> identical
cmp /tmp/DispatchController.orig .../DispatchController.java -> identical
IDENTICAL
```

`git diff -U0 -- backend/src/main` shows only the developer's additions (44 insertions, 0 removed lines; PartService 21, DispatchController 23) and none of the sabotage text (`< threshold)`, `[+0-9]`, `if (false)`, `got "`). The full suite afterwards: `Tests run: 120, Failures: 0, Errors: 0` (see `test-run.txt`). The developer changes themselves are still uncommitted in the working tree, as before this task; the tester made no production edits.
