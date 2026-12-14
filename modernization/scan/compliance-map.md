# Compliance map

Status: draft

## Method

Started from the 27 `PII` findings in `modernization/scan/cve-sast-secrets-report-raw.md` (24 person-or-address-field hits, 3 card-number hits). The three card-number hits are SVG path coordinates and are false positives (`frontend/src/app/how-it-works/how-it-works.component.html:45`, `frontend/src/app/how-it-works/how-it-works.component.html:49`, `frontend/src/app/how-it-works/how-it-works.component.html:115`). The scanner's fields were then widened by reading the three model classes and the request DTOs for any field that holds a person's name, a free-text field or an identifier of a user. `modernization/analyse/code-graph-raw.md` does not exist yet (Phase 2), so each path below was followed by reading source (tier-1 reads, not graph edges).

Legal classification (for example GDPR personal data) is not decided here. This document records where data goes; it does not assert a regulation applies.

## PII fields

| Field | Where defined | Nature |
|---|---|---|
| `customerName` | `backend/src/main/java/com/serviceforge/model/Job.java:9` | free text typed by a user; the MCP sanitiser treats the values as company names but nothing enforces that (`mcp-server/src/sanitize.ts:7-8`, `backend/src/main/java/com/serviceforge/dto/BookJobRequest.java:13-14`) |
| technician `name` | `backend/src/main/java/com/serviceforge/model/Technician.java:6` | seeded with person-style names (`backend/src/main/java/com/serviceforge/data/MockDataStore.java:32-34`) |
| technician `region` | `backend/src/main/java/com/serviceforge/model/Technician.java:7` | location label (North, South, East), not an address (`backend/src/main/java/com/serviceforge/data/MockDataStore.java:32-34`) |
| reservation `user` | `backend/src/main/java/com/serviceforge/model/PartReservation.java:19` | identifier of the person who reserved; free text up to 100 characters (`backend/src/main/java/com/serviceforge/service/PartService.java:287-292`) |
| reservation `notes` | `backend/src/main/java/com/serviceforge/model/PartReservation.java:21` | free text up to 500 characters; may contain anything a user types (`backend/src/main/java/com/serviceforge/service/PartService.java:294-296`) |

## Flows

Columns: capture, storage, transmission, exposed to which caller. Backend storage is the in-memory lists only; there is no database (`backend/src/main/java/com/serviceforge/data/MockDataStore.java:19-21`). Logging: Not found in source code (searched: "Logger", "Slf4j", "System.out" in `backend/src/main`), so no flow writes the field to a backend log.

| Id | Field | Capture | Storage | Transmission | Exposed to |
|---|---|---|---|---|---|
| PII-01 | `customerName` | UI text input (`frontend/src/app/technician-calendar/technician-calendar.component.html:38`), sent as `customerName` (`frontend/src/app/technician-calendar/technician-calendar.component.ts:57`) by POST (`frontend/src/app/services/technician.service.ts:23-25`); API entry with a not-blank check (`backend/src/main/java/com/serviceforge/controller/JobController.java:25-26`, `backend/src/main/java/com/serviceforge/dto/BookJobRequest.java:13-14`) | in-memory only: `Job` object (`backend/src/main/java/com/serviceforge/service/TechnicianAvailabilityService.java:83`), added to the jobs list (`backend/src/main/java/com/serviceforge/data/MockDataStore.java:90-93`) | 201 response with the job (`backend/src/main/java/com/serviceforge/controller/JobController.java:33`); per-technician job list (`backend/src/main/java/com/serviceforge/controller/TechnicianController.java:37-44`); job board rows (`backend/src/main/java/com/serviceforge/service/JobBoardService.java:36-37`, `backend/src/main/java/com/serviceforge/controller/DispatchController.java:68`); rendered in two screens (`frontend/src/app/technician-calendar/technician-calendar.component.html:24`, `frontend/src/app/job-board/job-board.component.html:44`); MCP output of `get_jobs` (`mcp-server/src/server.ts:58`), passed through the sanitiser (`mcp-server/src/server.ts:13`) which leaves names as is (`mcp-server/src/sanitize.ts:7-8`) | any caller of the open API on port 8080, any browser user of the UI, the MCP host and model |
| PII-02 | technician `name` | no capture path: seeded only (`backend/src/main/java/com/serviceforge/data/MockDataStore.java:32-34`); `setName` exists (`backend/src/main/java/com/serviceforge/model/Technician.java:23`) but Not found in source code (searched: "setName(" callers in `backend/src/main`) | in-memory only: technicians list (`backend/src/main/java/com/serviceforge/data/MockDataStore.java:25`) | technician list and detail (`backend/src/main/java/com/serviceforge/controller/TechnicianController.java:25-35`); `technicianName` on job board rows (`backend/src/main/java/com/serviceforge/service/JobBoardService.java:33-37`); inside the 409 conflict message (`backend/src/main/java/com/serviceforge/service/TechnicianAvailabilityService.java:76-80`, returned at `backend/src/main/java/com/serviceforge/controller/JobController.java:38-39`); MCP `get_jobs` output (`mcp-server/src/server.ts:58`) | any API caller, UI users, MCP host and model |
| PII-03 | reservation `user` | API entry only: request field on the job-scoped reserve (`backend/src/main/java/com/serviceforge/controller/ReservationController.java:31-34`, `backend/src/main/java/com/serviceforge/dto/ReserveRequest.java:7`); the UI does not send it (`frontend/src/app/services/parts.service.ts:18-20`); the sku route stores the fixed value "api" (`backend/src/main/java/com/serviceforge/service/PartService.java:125-126`) | in-memory only: reservation rows (`backend/src/main/java/com/serviceforge/service/PartService.java:211-215`) | 201 result (`backend/src/main/java/com/serviceforge/service/PartService.java:217-218`); every serialised reservation includes `user` (`backend/src/main/java/com/serviceforge/model/PartReservation.java:64-66`) via list (`backend/src/main/java/com/serviceforge/controller/DispatchController.java:151-158`); MCP `list_reservations` (`mcp-server/src/server.ts:114`), redacted for email, phone and card patterns only (`mcp-server/src/sanitize.ts:38-41`) | any API caller; MCP host and model |
| PII-04 | reservation `notes` | API entry only (`backend/src/main/java/com/serviceforge/dto/ReserveRequest.java:7`, `backend/src/main/java/com/serviceforge/service/PartService.java:293-296`); no UI field sends it | in-memory only (`backend/src/main/java/com/serviceforge/model/PartReservation.java:21`) | returned in the reserve result and in reservation lists, omitted when null (`backend/src/main/java/com/serviceforge/model/PartReservation.java:11`, `backend/src/main/java/com/serviceforge/model/PartReservation.java:68-70`); MCP output cleaned: email, card and phone redacted and instruction-like text replaced (`mcp-server/src/sanitize.ts:44-47`); no rule reads it (`backend/src/main/java/com/serviceforge/service/PartService.java:32-33`) | any API caller; MCP host and model |

Notes that affect the map:

- The backend has no authentication, so "exposed to" is any caller that can reach the port (Not found in source code; searched "spring-security", "authenticat", "authoriz", "bearer" in `backend/`).
- Responses are not field-filtered: the backend returns whole model objects (`backend/src/main/java/com/serviceforge/controller/TechnicianController.java:42-43`).
- Retention and deletion: Not found in source code (searched: "retention", "purge", "delete" on jobs or technicians in `backend/src/main`). A reservation can be removed by id (`backend/src/main/java/com/serviceforge/service/PartService.java:133-144`); jobs have no delete path. NEEDS-EVIDENCE for any retention rule.
- Consent, data-subject access or erasure: Not found in source code (searched: "consent", "gdpr", "erase", "export" in `backend/src/main`, `frontend/src/app`). NEEDS-EVIDENCE.

## Regulated data not found

Searches over `backend/src/main`, `frontend/src/app`, `mcp-server/src` (non-test), case-insensitive:

- Payment card data: Not found in source code (searched: "card", "cvv", "pan", "iban" as field names). The three scanner card-number hits are SVG coordinates, see Method. The MCP sanitiser contains a card-number pattern that redacts such values if they appear in text (`mcp-server/src/sanitize.ts:14-15`).
- Government identifiers, health data, date of birth: Not found in source code (searched: "ssn", "passport", "dob", "birth", "health").
- Postal address, email address, phone number as stored fields: Not found in source code (searched: "address", "email", "phone" in `backend/src/main` and `frontend/src/app`). The only matches are the sanitiser's redaction patterns (`mcp-server/src/sanitize.ts:13-17`).
- Credentials and tokens: Not found in source code (searched: "password", "token", "secret", "api key"; the single "token" hit is the word for LLM tokens in a comment at `mcp-server/src/budget.ts:1`); consistent with the empty secrets scan in `modernization/scan/cve-sast-secrets-report.md`.
- Geolocation of technicians: Not found in source code (searched: "latitude", "lng", "gps", "location"); `region` is a label only.

## Suspected injection

None logged for this document.
