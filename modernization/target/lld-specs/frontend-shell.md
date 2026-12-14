# LLD: frontend shell, services, models

Module: `frontend/src/app` (shell, `services/`, `models/`). Routing mode: Rewrite. Task T-18. ADR-004.

## Legacy
- Angular ^17.3, NgModule style, hash routing: `''` → Dashboard, `/job-board` → Job Board, `/how-it-works` → How it works, `**` → `''`.
- `AppComponent` holds the header and nav.
- Services (`providedIn: 'root'`), base URL `environment.apiBaseUrl` = `http://localhost:8080/api` (hardcoded, no production environment file):
  - `TechnicianService`: `GET /technicians`, `GET /technicians/{id}/jobs`, `POST /jobs`.
  - `PartsService`: `GET /parts`, `POST /parts/{sku}/reservations`, `GET /reservations`, `POST /reservations/{id}/confirm`, `DELETE /reservations/{id}`.
  - `JobBoardService`: `GET /jobs?date&status`.
- Models: job, job-board, part, technician.
- Not called by the frontend: low-stock, availability, `POST /jobs/{id}/reservations`, `POST /reservations/{id}/release`.

## Target
- React + TypeScript + Vite; hash routing with the same four routes.
- One service module per legacy service; components do not call `fetch` directly (UP-05).
- API base URL is build-time configuration with the legacy value as the dev default.
- Types mirror the legacy models; the frontend still calls only the endpoints it calls today.

## Tests
`job-board.md` JB-01, JB-12; shell routing is covered by T-18's acceptance criterion.
