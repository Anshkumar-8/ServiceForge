# Feature 4 decisions: low-stock list

Status: **SHIP APPROVED BY FEATURE OWNER on 2026-12-11.** The feature owner approved the recorded defaults and final Ship decision; no implementation or test changes were requested. Proceed through the repository PR/ship process.

- **D1 Logic lives in `PartService`.** One new read-only method under the existing lock, built from the existing private `row(part)` so availability is calculated in exactly one place (Feature 2 D3). The controller only parses and wraps.
- **D2 Threshold is digits only.** `[0-9]+`, then `Integer.parseInt` with overflow caught. `+3`, `-0`, decimals, empty, missing and repeated parameters are 400 with an `ApiError` that names `threshold` but does not echo the raw value. `00` is accepted as 0. In tests, send `+3` as `%2B3`, because a literal `+` in a query string decodes to a space.
- **D3 Negative backstop.** `PartService` also rejects a negative threshold with `InvalidBookingException`, and the controller method catches it itself (`DispatchController` has no shared handler), so a direct caller cannot cause a 500.
- **D4 Empty result.** 200 with `[]`. The HTTP-level test uses a `MockDataStore` subclass overriding `getAllParts()`; subclass parts need non-null ids. That store works for the list query only.
- **D5 Reserved route.** `low-stock` is a reserved path under `/api/parts`; a sku with that name could not be fetched. No such sku exists. Not enforced in code.
- **D6 Method not allowed.** Spring's default 405 body is accepted for POST, PUT and DELETE on the new path (L13 checks the status only).
- **D7 Sorting.** `available` ascending, then part id ascending. No `reserved` field and no other sort order (spec OQ2, OQ3 taken as written).
- **D8 Required threshold.** `threshold` is required; no default is stored or applied (spec A3/OQ1).
- **D9 Response and negative backstop.** The service-level negative check stays. Unsupported methods retain Spring's default 405 response body; the trailing-slash 404 default is also accepted.
- **D10 Row shape and empty result.** Rows retain the existing `GET /api/parts` shape without a `reserved` field; no matches return 200 with `[]`.
- **D11 Reserved route segment.** `low-stock` is reserved under `/api/parts`; no seeded part uses that SKU.
- **D12 Final Ship gate.** The feature owner explicitly approved Ship on 2026-12-11 after the review and pipeline gates. This authorizes proceeding to the repository PR/ship process; it does not itself mean a PR was merged or the change deployed.
