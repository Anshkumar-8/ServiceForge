# Feature 4 decisions: low-stock list

Status: **PROPOSED DEFAULTS, not yet confirmed by the human.** They come from `pipeline/design/feature-4-design-review.md` and were applied so the pipeline could continue. Change any of them and the developer and tester steps repeat.

- **D1 Logic lives in `PartService`.** One new read-only method under the existing lock, built from the existing private `row(part)` so availability is calculated in exactly one place (Feature 2 D3). The controller only parses and wraps.
- **D2 Threshold is digits only.** `[0-9]+`, then `Integer.parseInt` with overflow caught. `+3`, `-0`, decimals, empty, missing and repeated parameters are 400 with an `ApiError` that names `threshold` but does not echo the raw value. `00` is accepted as 0. In tests, send `+3` as `%2B3`, because a literal `+` in a query string decodes to a space.
- **D3 Negative backstop.** `PartService` also rejects a negative threshold with `InvalidBookingException`, and the controller method catches it itself (`DispatchController` has no shared handler), so a direct caller cannot cause a 500.
- **D4 Empty result.** 200 with `[]`. The HTTP-level test uses a `MockDataStore` subclass overriding `getAllParts()`; subclass parts need non-null ids. That store works for the list query only.
- **D5 Reserved route.** `low-stock` is a reserved path under `/api/parts`; a sku with that name could not be fetched. No such sku exists. Not enforced in code.
- **D6 Method not allowed.** Spring's default 405 body is accepted for POST, PUT and DELETE on the new path (L13 checks the status only).
- **D7 Sorting.** `available` ascending, then part id ascending. No `reserved` field and no other sort order (spec OQ2, OQ3 taken as written).
