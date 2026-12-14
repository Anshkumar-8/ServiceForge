# LLD: frontend parts reservation

Module: `PartsReservationComponent` (embedded in the dashboard). Routing mode: Rewrite. Task T-19. Features F2, F3.

## Legacy
- Parts list, reserve, confirm, and release. The release button asks for a browser confirm first (`pipeline/features/feature-3-release-reservation.md` S6, OQ5). Backend error text is shown to the user.
- Calls `PartsService` (see `frontend-shell.md`). Release uses `DELETE /reservations/{id}`; the status route `POST …/release` is not used.
- No spec exists (inventory); F2-R30 and F3-T14 were manual checks.

## Target
- Same flow and messages in React; after a reserve or release, refresh both the reservation list and part availability, without a page reload.
- Scenarios `RP-22` and `CR-18` are written before the component (R-08).

## Tests
`reserve-part.md` RP-22, `confirm-release-reservation.md` CR-18.
