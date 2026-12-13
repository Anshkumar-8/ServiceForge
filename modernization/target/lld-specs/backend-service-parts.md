# LLD: backend parts service (`PartService`, critic)

Routing mode: Rewrite with compliance review. Task T-05. ADR-003.

## Rules to preserve (from the inventory and F2–F4 specs)
- `available = quantityOnHand − Σ(HELD + CONFIRMED reservations whose job is not CANCELLED)`. On-hand is never decremented. Rows expose `quantityOnHand`, `stock` (a duplicate) and `available`.
- `reserveForJob` validation order: shape (400) → idempotency replay → job (404) → parts (404) → job SCHEDULED (409) → one active hold per job+part (409) → stock (409). All-or-nothing across items.
- Idempotency: keyed by `requestId`; fingerprint `jobId|sorted(partId×qty)` (user and notes excluded); same id + same fingerprint returns the stored result; different fingerprint gives 409; only successes are remembered.
- The sku route has no idempotency; it generates a UUID `requestId` and uses user "api".
- Confirm: HELD → CONFIRMED when the critic approves (HELD, job SCHEDULED, quantity ≥ 1, available not negative). On rejection → REJECTED with `decisionReason`. If the critic throws, stay HELD and return 503.
- Release: `POST …/release` sets RELEASED (repeat is a 200 no-op); `DELETE` removes the row (repeat is 404). Both stay (C-3).
- `notes` is stored text and never read by a rule (`pipeline/rules/job-notes-injection-guardrail.md`).
- No expiry exists and none is added (A-6).
- Low-stock reads take the lock for a consistent snapshot (`pipeline/features/feature-4-low-stock-list.md` S2).

## Target changes
- The lock moves to the store (ADR-003); the service calls it. Behaviour is otherwise identical.

## Tests
`reserve-part.md`, `confirm-release-reservation.md`, `low-stock.md`.
