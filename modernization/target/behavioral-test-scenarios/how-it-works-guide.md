# Scenarios: in-app guide (F-13)

Capability: the static "How it works" page. Module: `frontend/src/app/how-it-works`. Tasks: T-06 (HUMAN), T-28, T-32. No baseline test exists for any F-13 AC; scenarios are new Vitest tests anchored to the gap scenarios, plus a text diff of the legacy page against the target page. Anchor key as in `technician-roster.md`.

## Scenarios

| Id | Given | When | Then | ACs covered | Parity anchor |
|---|---|---|---|---|---|
| HW-01 | the guide renders | the page loads (a spy on `fetch`) | fixed text, drawings and five screenshots `01-home`, `02-booking-error`, `03-held`, `04-confirmed`, `05-error`; no data call is made | AC-13.1 | GAP AC-13.1 |
| HW-02 | the target page source | a search for form inputs in the page | none found; nothing to execute | AC-13.2 | GAP AC-13.2 (NEEDS-EVIDENCE: absence AC) |
| HW-03 | the guide renders | the page loads | title "From a click in the browser to a rule in the server"; nine in-page links "1 · System map" to "9 · Demo script"; nine section headings "Who talks to whom", "What the user sees", "Booking a job: the 45-minute rule", "Reserving parts: the life of a reservation", "Every endpoint, and who uses it", "The MCP dispatcher and its guardrails", "Ten days, one pipeline", "Understand the current system, then design its target", "A two-minute live demo that works" | AC-13.3 | GAP AC-13.3 |
| HW-04 | an in-page link | it is clicked | `scrollIntoView({ behavior: 'smooth' })` runs for that section and `window.location.hash` is unchanged | AC-13.4 | GAP AC-13.4 |
| HW-05 | the reservation illustration | it renders | four bars of ten cells for CAP-40UF with 10, 9, 9, 10 available; free cells green; held cells light blue in the second bar and dark blue otherwise | AC-13.5 | GAP AC-13.5 |
| HW-06 | the target page source | a search for reads and writes (storage, fetch, XHR) | none found | AC-13.6 | GAP AC-13.6 (NEEDS-EVIDENCE: absence AC) |
| HW-07 | the target page source | a search for a call that could fail | none found | AC-13.7 | GAP AC-13.7 (NEEDS-EVIDENCE: absence AC) |
| HW-08 | the target page source | a search for a rule branch beyond the cell colour | only `cellFill` found | AC-13.8 | GAP AC-13.8 (NEEDS-EVIDENCE: absence AC) |

## Conditional on open decision ADR-018 (T-06, HUMAN)

| Id | Given | When | Then | ACs covered | Parity anchor |
|---|---|---|---|---|---|
| HW-IF-CONFIRM | T-06 confirms ADR-018 | the rendered text of the legacy page is diffed against the target page | the diff shows only strings that name the legacy stack (for example "Angular", "Java 17"); headings, sections, links, drawings and screenshots are identical; the five screenshots stay the legacy images and are stale until a person retakes them (C-3) | AC-13.1, AC-13.3 | harness text diff; ADR-018 |
| HW-IF-REJECT | T-06 rejects ADR-018 | the same diff | the diff is empty | AC-13.1, AC-13.3 | harness text diff |
