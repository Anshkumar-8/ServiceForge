# LLD: `frontend/src/app/dashboard`

Mode: Automated transform (8-line template, no logic). Container: `Web Frontend`. Tasks: T-27, T-32. Features: F-12.

## Responsibilities

- Render the dashboard route as two stacked sections: step 1 "Feature 1 — Technician Availability Calendar" titled "Who is free, and when" containing `TechnicianCalendar`, and step 2 "Feature 2 — Parts Stock Reservation" titled "Hold, confirm and release parts for a job" containing `PartsReservation` (AC-12.4; `frontend/src/app/dashboard/dashboard.component.html:1-23`).
- Nothing else: no state, no data call.

## API surface

| Item | Content |
|---|---|
| Component | `export function DashboardPage(): JSX.Element` with no props |
| Output | two `<section>` elements in order; headings use the exact strings above including the em dash; children `<TechnicianCalendar/>` then `<PartsReservation/>` |
| Transform rule | Angular template to JSX mechanically: `class` to `className`, self-closing child selectors `<app-technician-calendar>` and `<app-parts-reservation>` to the React components; classes and nesting unchanged. The legacy `dashboard.component.ts` (8 lines) is dropped |

## Data ownership

None.

## Internals

- Validation, error contract, concurrency: none. The module has no branch (routing table: 0 branches).
- Review step required by the mode: a text diff of the rendered legacy dashboard against the React output; the only allowed differences are none (the stack names live in the header, not here).
- Test (T-27, T-32): Vitest renders `DashboardPage` and asserts both section headings, both step labels, and that the two child components are present in order. Closes the zero test score of the routing table (`complexity-routing-table.md`). Scenario `app-navigation.md` AN-03.

## Integration

- Parent: `AppShell` route `/`. Children: `frontend-src-app-technician-calendar.md`, `frontend-src-app-parts-reservation.md`.
