# LLD: frontend technician calendar

Module: `TechnicianCalendarComponent` (embedded in the dashboard). Routing mode: Rewrite with compliance review. Task T-20. Feature F1.

## Legacy
- Technician select, a job table, and a booking form with `customerName` (`technician-calendar.component.html:24` shows the customer name).
- No spec exists for this component (inventory), so there is no legacy test to port (R-08).
- Calls `TechnicianService`: list technicians, list jobs, book a job. Backend errors (409 overlap, 400, 404) are shown to the user. NEEDS-EVIDENCE: exact message placement.

## Target
- Same controls and flow in React. The booking form posts through the service and refreshes the table.
- Write the scenario file first (`technician-availability.md` TA-09), then the component.
- `customerName` is user input; it is not logged or stored client-side (PII-01).

## Tests
`technician-availability.md` TA-09.
