# LLD: `frontend/src/app/how-it-works`

Mode: Automated transform with review (static page, one `cellFill` branch). Container: `Web Frontend`. Tasks: T-06 (HUMAN), T-28, T-32. Features: F-13.

## Responsibilities

- Render the static guide: title "From a click in the browser to a rule in the server", a row of nine in-page links ("1 · System map" to "9 · Demo script"), nine sections with the exact headings of AC-13.3 (`frontend/src/app/how-it-works/how-it-works.component.html:4`, `7`, `12`, `58`, `70`, `103`, `145`, `166`, `178`, `208`, `242`), SVG drawings, and five screenshots `01-home`, `02-booking-error`, `03-held`, `04-confirmed`, `05-error` (AC-13.1, AC-13.3).
- Smooth-scroll to a section when an in-page link is clicked without changing the address (AC-13.4; `how-it-works.component.ts:20-24`).
- Draw the reservation illustration: four bars of ten cells for CAP-40UF with 10, 9, 9, 10 available; free cells green, held cells light blue in the second bar and dark blue otherwise (AC-13.5; `how-it-works.component.ts:10-18`, `how-it-works.component.html:129`).
- Make no API call, read and write nothing, have no input (AC-13.2, AC-13.6, AC-13.7).

## API surface

| Item | Content |
|---|---|
| Component | `export function HowItWorksPage(): JSX.Element`, no props |
| Helper | `cellFill(bar: number, cell: number): 'free' \| 'held-light' \| 'held-dark'`: pure function reproducing the legacy branch of AC-13.5 (the only branch of the page). Ported by reading `how-it-works.component.ts:10-18` exactly |
| Scroll | `onJump(e: React.MouseEvent, id: string)`: `e.preventDefault(); document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })`; the link `href` is not a route, so `window.location.hash` does not change |
| Assets | the five screenshots are copied unchanged into `frontend/public/assets` or the path the legacy used (`frontend/src/assets`) |

## Data ownership

None. The three SVG card-number-like coordinates (`how-it-works.component.html:45`, `49`, `115`) are static drawing data, not PII (SEC-9, `compliance-map.md`, Method); they are carried unchanged.

## Internals

- ADR-018 (open, T-06): the only words that may differ from the legacy are those that name the legacy stack. If a person confirms ADR-018, a text diff of legacy page against target page shows only those strings; if not, the diff is empty. The five screenshots show the Angular build and are carried unchanged either way until a person decides to retake them (C-3; they are stale under the confirm branch). Scenarios `how-it-works-guide.md` HW-IF-CONFIRM and HW-IF-REJECT.
- No `dangerouslySetInnerHTML`: the legacy HTML is converted to JSX, not injected as a string (SEC-6 lint rule).
- Validation, error contract, concurrency: none.
- Test (T-28, T-32): title, nine links, nine headings, five image sources, link click leaves `window.location.hash` unchanged and calls `scrollIntoView` with `{ behavior: 'smooth' }`, `cellFill` truth table (bar 2 held light blue, others dark blue held cells, free green).

## Integration

- Parent: `AppShell` route `/how-it-works`. No children, no services. Does not import `ApiClient`.
