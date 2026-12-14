# Scenarios: navigate the application (F-12)

Capability: the shell, header, dashboard and hash routing of the React frontend. Modules: `frontend/src/app`, `frontend/src/app/dashboard`, `frontend/src/app/services`. Tasks: T-06 (HUMAN), T-25, T-26, T-27, T-32. No baseline test exists for any F-12 AC; every scenario is a new Vitest test (outside the lock) anchored to the gap scenario. Absence ACs carry the recorded search as their evidence. Anchor key as in `technician-roster.md`.

## Scenarios

| Id | Given | When | Then | ACs covered | Parity anchor |
|---|---|---|---|---|---|
| AN-01 | any screen's `ApiClient` call (mocked `fetch`) | it builds a URL | the base is `http://localhost:8080/api` | AC-12.1 | GAP AC-12.1 |
| AN-02 | the target shell source | a search for input validation in the shell (`Validators`, `canActivate` equivalents, any form handler in `AppShell`) | none found; the shell validates no input; nothing to execute | AC-12.2 | GAP AC-12.2 (NEEDS-EVIDENCE: absence AC); search recorded by T-32 |
| AN-03 | the dashboard route renders | `#/` | two sections in order: step 1 "Feature 1 — Technician Availability Calendar" titled "Who is free, and when" holding `TechnicianCalendar`, and step 2 "Feature 2 — Parts Stock Reservation" titled "Hold, confirm and release parts for a job" holding `PartsReservation` | AC-12.4 | GAP AC-12.4 |
| AN-04 | the shell renders | any route | header shows the logo, "ServiceForge", "Field service management: schedule technicians, reserve parts", links Dashboard, Job Board, How it works with the current one highlighted; badge text follows the ADR-018 decision below | AC-12.3 | GAP AC-12.3 |
| AN-05 | hash routing | `#/`, `#/job-board`, `#/how-it-works`, `#/nowhere` | the dashboard, the job board, the guide, and for the last a redirect to the dashboard; routing uses the part after `#` | AC-12.5 | GAP AC-12.5 |
| AN-06 | the target frontend source | a search for `localStorage` and `sessionStorage` in `frontend/src` | none found; the shell stores nothing | AC-12.6 | GAP AC-12.6 (NEEDS-EVIDENCE: absence AC) |
| AN-07 | the application | an unknown address is opened | no error is shown; the app redirects to the dashboard | AC-12.7 | GAP AC-12.7 |
| AN-08 | the target frontend source | a search for a guard, sign-in, `role` or `canActivate` equivalent in non-test source | none found; no sign-in, role or access rule (also holds under ADR-008 replicate) | AC-12.8 | GAP AC-12.8 (NEEDS-EVIDENCE: absence AC) |

## Conditional on open decision ADR-018 (T-06, HUMAN)

| Id | Given | When | Then | ACs covered | Parity anchor |
|---|---|---|---|---|---|
| AN-IF-CONFIRM | T-06 confirms ADR-018 | the shell renders | badges read "Java 21 · Spring Boot 3", "React" and "MCP dispatcher"; every other header word equals the legacy; the harness UI-text whitelist holds exactly these strings | AC-12.3 | GAP AC-12.3; ADR-018 |
| AN-IF-REJECT | T-06 rejects ADR-018 | the shell renders | badges read "Java 17 · Spring Boot 3", "Angular 17" and "MCP dispatcher" as in the legacy; these statements are false for the target and are recorded as a known inaccuracy by the person | AC-12.3 | GAP AC-12.3 |

## Conditional on open decision ADR-008 (T-02, HUMAN)

| Id | Given | When | Then | ACs covered | Parity anchor |
|---|---|---|---|---|---|
| AN-IF-AUTH-NONE | T-02 records replicate-none | any write route is called with no credential | it behaves exactly as in the legacy (no 401, no 403); T-37 documents that port 8080 is for trusted callers only | AC-12.8 | GAP AC-12.8; ADR-008 |
| AN-IF-AUTH-ADD | T-02 records add-authentication | not specified | NEEDS-EVIDENCE: this is new scope; AC-12.8 and AC-10.1 change and a new backlog and scenario set are planned by a person; no scenario is written here | AC-12.8, AC-10.1 | none |
