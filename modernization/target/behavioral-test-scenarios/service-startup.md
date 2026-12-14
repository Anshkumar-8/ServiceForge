# Scenarios: start the service with demo data and browser access (F-14)

Capability: back-end start-up, seed, port and CORS. Modules: `com.serviceforge`, `com.serviceforge.data`, `com.serviceforge.model`. Tasks: T-08, T-13, T-15, T-35. Anchor key as in `technician-roster.md`. The CORS scenario needs a Spring context because every baseline backend test uses `MockMvcBuilders.standaloneSetup`, which does not load `ServiceForgeApplication#corsConfigurer` (`gap-scenarios.md`, Grounding).

## Scenarios

| Id | Given | When | Then | ACs covered | Parity anchor |
|---|---|---|---|---|---|
| SS-01 | the target backend configuration | the application is configured and started | application name `serviceforge-backend`, port 8080 | AC-14.1 | GAP AC-14.1 (`@SpringBootTest` reading the environment); NFR-11 |
| SS-02 | the target backend source | a search for validated start-up settings (`@Value`, `Environment`, `ConfigurationProperties`) in `backend/src` | none found; no start-up setting is validated; nothing to execute | AC-14.2 | GAP AC-14.2 (NEEDS-EVIDENCE: absence AC) |
| SS-03 | the target backend | a search for a rendered page or view | none found; the back end renders no page | AC-14.3 | GAP AC-14.3 (NEEDS-EVIDENCE: absence AC) |
| SS-04 | a clean start | `GET /api/technicians`, `/api/jobs`, `/api/parts`; restart | 3 technicians, 3 jobs dated today, 5 parts with the values of AC-1.1, AC-1.6 and AC-5.1; a restart returns everything to this seed | AC-14.4, AC-1.1, AC-1.6, AC-5.1 | #13 `r31_getPartsHasUniqueSkuAndPart4And5Availability` (T-15, ported unchanged) |
| SS-05 | the application started with its web layer (`@SpringBootTest` + `MockMvc`) | `GET /api/parts` with `Origin: http://localhost:4200`; the same with `Origin: http://example.com`; `OPTIONS` pre-flight | the first response allows `http://localhost:4200`; the second is not allowed; allowed methods GET, POST, PUT, DELETE, OPTIONS (five, as the code lists, C-5); the property `serviceforge.cors.allowed-origin` is not read | AC-14.6 | GAP AC-14.6; harness header diff |
| SS-06 | the target backend source | a search for start-up error handling beyond the framework | none found | AC-14.5 | GAP AC-14.5 (NEEDS-EVIDENCE: absence AC) |
