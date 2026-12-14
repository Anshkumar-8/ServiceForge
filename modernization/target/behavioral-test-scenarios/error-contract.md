# Capability: error contract (cross-feature)
Story S-11. One mapping, many controllers (ADR-008). Legacy mapping: InvalidBookingException or unreadable JSON → 400; IllegalArgumentException → 404; IllegalStateException → 409; CriticUnavailableException → 503; body `{"message": "..."}` (`ApiError`). Classification: parity.

## Scenarios
| Id | Given / When / Then | ACs covered | Parity anchor |
|---|---|---|---|
| EC-01 | Given any 400, 404, 409 or 503 from an endpoint listed in `lld-specs/backend-controller.md`, then the body is `{"message": "..."}` with a non-empty message. | F2-R29 | map at T-01 |
| EC-02 | Given malformed JSON on a `POST`, then 400 with an `ApiError` body (not Spring's default). | F2-R29 | map at T-01 |
| EC-03 | Given a `@Valid` failure on `POST /api/jobs`, then the response equals the legacy response byte for byte until C-1 is decided. | C-1, A-5 | none (NEEDS-EVIDENCE: capture at T-01) |
| EC-04 | Given any unexpected exception, then the response is a bounded error with no stack trace in the body. | F5-AC10 | none (NEEDS-EVIDENCE: no legacy test) |
