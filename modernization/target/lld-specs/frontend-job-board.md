# LLD: frontend job board, dashboard, how-it-works

Modules: `JobBoardComponent`, `DashboardComponent`, `HowItWorksComponent`. Routing mode: Rewrite with compliance review. Tasks T-21, T-22. Feature F5.

## Legacy
- Job board: read-only table (`job-board.component.html:44` shows the customer name) with date and status filters; loading, empty and error states. 13 specs exist (`job-board.component.spec.ts` 11, `job-board.service.spec.ts` 2).
- Dashboard embeds the calendar and parts components.
- How-it-works: static page, ~225 lines of markup, screenshots in `assets/how-it-works/*.png`. No AC covers it (B-8).

## Target
- Same states and texts, including "No jobs match the selected filters." (F5-AC7).
- Labelled controls, column headers, status as text (F5-AC11). NEEDS-EVIDENCE: a keyboard test beyond the legacy specs.
- Read-only: no mutation controls and no write request (F5-AC9).
- Port the 13 specs to Vitest; keep their assertions.
- The how-it-works images move with the app.

## Tests
`job-board.md` JB-01…JB-12.
