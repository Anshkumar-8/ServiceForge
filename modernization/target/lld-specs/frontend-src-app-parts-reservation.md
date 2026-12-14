# LLD: `frontend/src/app/parts-reservation`

Mode: Rewrite (compliance score 1 is a script artefact; PII-03 flows through this screen, so risk R-09 adds it to the T-34 compliance review by hand). Container: `Web Frontend`. Tasks: T-04 (HUMAN), T-31, T-32, T-34. Features: F-5, F-6, F-8, F-9, F-10. Highest-risk screen: zero test references, complexity 4. Built last in the frontend because ADR-012 may still be open.

## Responsibilities

- "Parts stock" table: SKU, Part, On hand, Available and a level bar (low when available is 1 or less, tag "out" at 0, "last one" at 1); empty list shows "No parts loaded." (AC-5.4; `frontend/src/app/parts-reservation/parts-reservation.component.html:1-25`).
- Reload stock when the screen starts and after every reserve, confirm or release (AC-5.5; `parts-reservation.component.ts:24-27`, `44-46`, `63-65`, `81-84`). On a stock load failure show the server `message` or "Could not load parts. Is the backend running?" (AC-5.7).
- Reserve form: Job ID (number, min 1), Part (list showing "name (n available)"), Quantity (number, min 1, default 1), Reserve button; with no job id or no part show "Fill in job ID and part." and call nothing (AC-6.5; `component.html:27-46`, `component.ts:15-17`, `36-40`). Success text "Reserved {quantity} x {sku} for job {jobId}." and reload both lists; failure shows the server `message` or "Could not reserve this part." (AC-6.6; `component.ts:42-49`, `94-96`).
- "Current reservations" table: ID, Job, Part (sku), Quantity, Status pill; empty "No reservations."; asks for all reservations with no filter at start and after every action; failure "Could not load reservations." or the server message (AC-10.3, AC-10.5; `component.html:50-73`, `component.ts:52-57`).
- Confirm button only on rows whose status is `HELD` (AC-8.3). On a 200 answer from confirm the text is "Confirmed reservation {id} ({quantity} x {sku})." and both lists reload. On failure: server `message` or "Could not confirm this reservation." and both lists still reload (AC-8.6; `component.ts:59-71`).
- Release button on every row: `window.confirm("Release reservation {id} ({quantity} x {sku} for job {jobId})?")`; on yes call DELETE, show "Released {quantity} x {sku} (reservation {id})." and reload; on no call nothing; failure "Could not release this reservation." or the server message and reload (AC-9.3, AC-9.5; `component.html:66`, `component.ts:75-92`).

## API surface

| Item | Content |
|---|---|
| Component | `export function PartsReservation(): JSX.Element` |
| State | `parts: Part[]`, `reservations: PartReservation[]`, `jobId: number \| ''`, `sku: string`, `quantity: number` (1), `message: string`, `error: string` |
| `reload()` | `Promise.all([ApiClient.getParts(), ApiClient.getReservations()])` run at mount and after each action (separate catch per list so each uses its own fallback text) |
| `reserve()`, `confirm(r)`, `release(r)` | as above; `release` uses `window.confirm` so the browser dialog and wording are unchanged |
| ADR-012 (open, T-04) | After a 200 from confirm the text is chosen by the person's decision. **Replicate branch:** always "Confirmed reservation {id} ({quantity} x {sku})." even when the answer's `status` is `REJECTED`. **Fix branch:** a rejection message built from `status` and `decisionReason`; the wording is not decided in this spec and must be supplied with the decision (NEEDS-EVIDENCE). Scenarios `confirm-reservation.md` CF-IF-REPLICATE and CF-IF-FIX |

## Data ownership

View state only. Reservation rows carry `user` and `notes` in the API response (ADR-010) but the type and the table render only ID, Job, Part, Quantity and Status, so PII-03 and PII-04 are not displayed (`frontend/src/app/models/part.model.ts:8-14`). Nothing is stored or logged.

## Internals

- The sku route always stores user "api" server-side; the screen sends only `jobId` and `quantity` (`parts.service.ts:18-20`).
- Concurrency: two quick clicks can send two requests; the backend lock and the one-active-hold rule (AC-6.8, AC-6.9) arbitrate; no client-side guard is added.
- React escapes server messages; no `dangerouslySetInnerHTML`.
- Level-bar rule: `available <= 1` low; tag "out" when `available === 0`; tag "last one" when `available === 1`; a pure helper `levelOf(available)` is unit tested.
- Tests (T-31, T-32; the 61 gap scenarios of these ACs are the source): AC-5.4, AC-5.5, AC-6.5, AC-6.6, AC-8.3, AC-8.6, AC-9.3, AC-10.3, AC-10.5. The ADR-012 test is written after T-04 and is pinned for the chosen branch only.

## Integration

- Calls `ApiClient.getParts`, `reserve`, `getReservations`, `confirm`, `release` (`frontend-src-app-services.md`). Hosted by `frontend-src-app-dashboard.md`. Backend behaviour in `com-serviceforge-service.md`.
