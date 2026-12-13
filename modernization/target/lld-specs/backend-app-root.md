# LLD: backend application root and configuration

Module: `ServiceForgeApplication` and `application.properties`. Routing mode: Automated transform. Tasks T-11, T-12. ADR-011.

## Legacy
- `server.port=8080`; `serviceforge.cors.allowed-origin=http://localhost:4200` (`application.properties:5`) is **not read**; the origin is hardcoded in a CORS bean on `/api/**` with methods GET, POST, PUT, DELETE, OPTIONS.
- No Actuator, no logging code, no security headers.

## Target
- CORS bean reads `serviceforge.cors.allowed-origin`; same default; same methods.
- `/health` returns 200, outside `/api`, no PII. NEEDS-EVIDENCE: whether it reports more than "up".
- Structured request log: method, path, status, duration. No bodies, no names (PC-04).
- Security headers: NEEDS-EVIDENCE for the exact set; pick at T-11 and record in an ADR if it changes behaviour.

## Tests
`delivery-gates.md` DG-05, DG-06; `pii-compliance.md`.
