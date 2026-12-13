# Capability: delivery gates and operability (new scope)
Story S-13. Legacy has no Dockerfile, CI workflow, lint config, health endpoint or logging (inventory searches: `Dockerfile`, `.github/workflows`, `.eslintrc`, `checkstyle`, `actuator`). Classification: new scope.

## Scenarios
| Id | Given / When / Then | ACs covered | Parity anchor |
|---|---|---|---|
| DG-01 | Given a pull request, then CI runs build, lint, test and dependency audit for all three containers. | T-AC-6 | none (new) |
| DG-02 | Given a dependency with a high or critical advisory, then CI fails. | T-AC-6 | none (new) |
| DG-03 | Given a committed secret, then the secrets gate fails the build. | T-AC-6 | none (new) |
| DG-04 | Given each container, then `docker build` produces an image that starts. | T-AC-6 | none (new) |
| DG-05 | Given a running backend, when `GET /health`, then 200, and the path is not under `/api`. | T-AC-5 | none (new) |
| DG-06 | Given `serviceforge.cors.allowed-origin` set to an origin, then `/api/**` responses allow that origin and no other. | NFR-05 | none (legacy ignores the property) |
| DG-07 | Given the parity harness, then it replays the request set on the legacy tag and the target and reports every difference. | T-AC-1 | none (new) |
