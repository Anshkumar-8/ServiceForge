# 06 Security

Status: draft

Evidence tier: tier-1 (AST graph, `modernization/analyse/code-graph-raw.md`) plus line reads. Subject: `backend`, `Angular frontend`, `MCP server` at tag `legacy-frozen-v1`. Scan findings are carried forward unchanged from `modernization/scan/cve-sast-secrets-report.md` and `modernization/scan/compliance-map.md`.

## Summary

- Dependency CVEs: the report shows 0 findings, but both npm audits and the Maven dependency scan did not run, so CVE status is NEEDS-EVIDENCE, not clean (`modernization/scan/cve-sast-secrets-report.md:20`, `modernization/scan/cve-sast-secrets-report.md:54-59`).
- SAST: 0 findings from a regex fallback scanner only; no semantic SAST ran (`modernization/scan/cve-sast-secrets-report.md:24`, `modernization/scan/cve-sast-secrets-report.md:64`).
- Secrets: 0 findings; no credential in the configuration files read (`modernization/scan/cve-sast-secrets-report.md:33`).
- PII scan: 27 findings, 24 on `customerName`, 3 false positives (SVG coordinates) (`modernization/scan/cve-sast-secrets-report.md:37-42`).
- Authentication and authorisation in the `backend`: Not found in source code (searched: "spring-security", "authoriz", "authenticat", "bearer", "Authorization", "Principal", "@PreAuthorize" in `backend/pom.xml`, `backend/src`, `frontend/src`, `mcp-server/src`). Six write routes are open to any caller that can reach port 8080 (`modernization/analyse/context-map.md:53`).
- The only access-control mechanisms in the subject live inside the `MCP server` process: scope, confirmation flag, call budget, output sanitiser (`mcp-server/src/server.ts:44-47`).

## Scan findings carried forward

| Id | Finding | Status | Evidence |
|---|---|---|---|
| SEC-01 | Dependency CVEs: 0 reported; npm audit for `frontend` and `mcp-server` not scanned (registry unreachable or unparsable output) | NEEDS-EVIDENCE | `modernization/scan/cve-sast-secrets-report.md:20`, `modernization/scan/cve-sast-secrets-report.md:56-57` |
| SEC-02 | Maven dependency CVEs not scanned (no offline scanner; parent BOM `spring-boot-starter-parent` 3.2.5 not resolved) | NEEDS-EVIDENCE | `modernization/scan/cve-sast-secrets-report.md:58`, `backend/pom.xml:9-10` |
| SEC-03 | Transitive Maven dependencies not resolved | NEEDS-EVIDENCE | `modernization/scan/cve-sast-secrets-report.md:63` |
| SEC-04 | SAST by `regex-fallback`: 0 findings; semantic SAST (injection, deserialisation, access control) did not run | open lead | `modernization/scan/cve-sast-secrets-report.md:24`, `modernization/scan/cve-sast-secrets-report.md:64` |
| SEC-05 | Secrets scan: 0 findings (regex fallback); `.mcp.json` and `.github/` are outside the subject and were not scanned | no finding, limited coverage | `modernization/scan/cve-sast-secrets-report.md:33`, `modernization/scan/cve-sast-secrets-report.md:65` |
| SEC-06 | PII scan: 27 findings, 24 `customerName` hits, 3 card-number false positives in SVG paths | confirmed by reading | `modernization/scan/cve-sast-secrets-report.md:39-42`, `frontend/src/app/how-it-works/how-it-works.component.html:45`, `frontend/src/app/how-it-works/how-it-works.component.html:49`, `frontend/src/app/how-it-works/how-it-works.component.html:115` |
| SEC-07 | Container images and infrastructure-as-code: none present at this checkpoint | absence | `modernization/scan/cve-sast-secrets-report.md:59` |

## Authentication and authorisation as implemented

### backend

- No authentication or authorisation exists. The `backend` declares only `spring-boot-starter-web`, `spring-boot-starter-validation` and `spring-boot-starter-test` as dependencies (`backend/pom.xml:24-38`). Searches listed in the Summary found nothing in any container.
- The six write routes are `POST /api/jobs` (`backend/src/main/java/com/serviceforge/controller/JobController.java:25-26`), `POST /api/parts/{sku}/reservations` (`backend/src/main/java/com/serviceforge/controller/DispatchController.java:130-131`), `POST /api/jobs/{jobId}/reservations`, `POST /api/reservations/{id}/confirm`, `POST /api/reservations/{id}/release` (`backend/src/main/java/com/serviceforge/controller/ReservationController.java:31-45`) and `DELETE /api/reservations/{id}` (`backend/src/main/java/com/serviceforge/controller/DispatchController.java:162-163`). None checks who the caller is.
- Reservation `user` is a free-text request field limited to 100 characters, not an identity (`backend/src/main/java/com/serviceforge/service/PartService.java:287-292`). The sku route stores the fixed value "api" (`backend/src/main/java/com/serviceforge/service/PartService.java:125-126`).
- Consequence read from the code: the `MCP server` scope and confirmation controls bind only callers that go through the `MCP server`. A caller that reaches port 8080 directly meets none of them (`backend/src/main/resources/application.properties:2`, `backend/src/main/java/com/serviceforge/controller/DispatchController.java:130-131`).
- Roles, sessions, tokens, CSRF protection: Not found in source code (searched: "csrf", "XSRF", "withCredentials", "token", "session" in `backend/src/main`, `frontend/src/app`).

### Angular frontend

- Sends no credentials: Not found in source code (searched: "Authorization", "withCredentials" in `frontend/src/app`). Its URLs and verbs are listed in `modernization/analyse/context-map.md:28`.
- The `HowItWorksComponent` page calls no API (`frontend/src/app/how-it-works/how-it-works.component.ts:3`).
- Raw HTML injection sinks: Not found in source code (searched: "innerHTML", "bypassSecurity" in `frontend/src/app`, non-test).

### MCP server

Access control inside the process (in-process only, not enforced by the `backend`):

| Control | Behaviour | Evidence |
|---|---|---|
| Scope | `read` is the default; an unknown value is an error, never upgraded to write; in `read` scope the write tools are not registered | `mcp-server/src/scope.ts:9-15`, `mcp-server/src/server.ts:118` |
| Confirmation gate | `reserve_part` and `release_part` call the backend only when `confirmed` is exactly `true` | `mcp-server/src/confirm.ts:13-15`, `mcp-server/src/server.ts:137-138`, `mcp-server/src/server.ts:164-168` |
| Call budget | default 100 calls; the same call failing 3 times is refused | `mcp-server/src/budget.ts:8-9`, `mcp-server/src/budget.ts:35-47` |
| Output sanitiser | every result passes `cleanValue`; emails, card-like and phone-like numbers redacted; instruction-like strings replaced; data header added | `mcp-server/src/server.ts:12-14`, `mcp-server/src/sanitize.ts:38-47` |
| Error text | cleaned and capped at 300 characters | `mcp-server/src/sanitize.ts:11`, `mcp-server/src/sanitize.ts:60-63` |
| Backend timeout | 5000 ms abort | `mcp-server/src/client.ts:5`, `mcp-server/src/client.ts:40-41` |

Limits of these controls as written: the sanitiser leaves `customerName` as is (`mcp-server/src/sanitize.ts:7-8`); the injection check is a fixed list of eight regular expressions (`mcp-server/src/sanitize.ts:19-28`); the `confirmed` flag is supplied by the caller of the tool, so the server verifies the flag, not that a human said yes (`mcp-server/src/confirm.ts:7-8`, `mcp-server/src/server.ts:131-133`). Scope, `MAX_CALLS` and the base URL come from environment variables (`mcp-server/src/index.ts:10-11`, `mcp-server/src/client.ts:4`).

```mermaid
flowchart LR
    subgraph untrusted["Callers (no identity checked)"]
        Browser["Angular frontend (browser)"]
        Host["MCP host and model"]
        Direct["Any caller of port 8080"]
    end
    MCP["MCP server"]
    BE["backend"]
    Browser -->|"HTTP, INFERRED"| BE
    Host -->|"stdio tools"| MCP
    MCP -->|"HTTP, INFERRED, scope + confirm + sanitise"| BE
    Direct -->|"HTTP, no auth"| BE
```

| Element | Source | Evidence |
|---|---|---|
| Angular frontend (browser) to backend, HTTP, INFERRED | `frontend/src/app/services/parts.service.ts:14-32` | nine HTTP edges, INFERRED, each URL matched by hand (`modernization/analyse/code-graph.md:81`) |
| MCP host and model to MCP server (stdio tools) | `mcp-server/src/index.ts:17` | `StdioServerTransport` connected to the server |
| MCP server to backend, HTTP, INFERRED | `mcp-server/src/client.ts:43-48` | `callBackend` uses `fetch` against `BASE_URL` |
| Scope, confirmation and sanitising on the MCP path | `mcp-server/src/server.ts:118`, `mcp-server/src/server.ts:137-138`, `mcp-server/src/server.ts:13` | see control table |
| Any caller of port 8080, no auth | `backend/src/main/resources/application.properties:2`, `backend/pom.xml:24-38` | port setting and absence of a security dependency |
| backend | `backend/src/main/java/com/serviceforge/ServiceForgeApplication.java:9-10` | Spring Boot application class |
| MCP server | `mcp-server/src/server.ts:44-45` | `createServer` builds `serviceforge-dispatch` |
| Angular frontend | `frontend/src/app/app.component.html:25`, `frontend/src/app/app.module.ts:14-19` | shell hosts routed screens via router-outlet |

## Transport, CORS and input handling

- CORS: one origin `http://localhost:4200` for `/api/**`, methods GET, POST, PUT, DELETE, OPTIONS (five; `modernization/scan/nfr-baseline.md` NFR-31 says four). No `PUT` route exists (`backend/src/main/java/com/serviceforge/ServiceForgeApplication.java:21-23`). The property `serviceforge.cors.allowed-origin` is never read (`backend/src/main/resources/application.properties:4-5`). CORS is a browser control; it does not restrict non-browser callers.
- TLS or HTTPS configuration: Not found in source code (searched: "ssl", "https", "keystore" in `backend/src/main`). `BASE_URL` defaults to `http://localhost:8080` (`mcp-server/src/client.ts:4`).
- Validation: `BookJobRequest` has `@NotNull` and `@NotBlank` annotations used with `@Valid` (`backend/src/main/java/com/serviceforge/dto/BookJobRequest.java:10-20`, `backend/src/main/java/com/serviceforge/controller/JobController.java:26`). No handler maps a bean-validation failure to `ApiError` (Not found in source code: searched `MethodArgumentNotValid` in `backend/src`); the body Spring returns was not run, NEEDS-EVIDENCE (`modernization/analyse/context-map.md:39`).
- The sku route reads `jobId` and `quantity` from an untyped `Map<String, Object>` body (`backend/src/main/java/com/serviceforge/controller/DispatchController.java:131-134`).
- The 400 for a non-numeric reservation id echoes the supplied path text (`backend/src/main/java/com/serviceforge/controller/DispatchController.java:168`).
- Reservation `notes` (500 characters) and `user` (100 characters) are stored as free text with length checks only (`backend/src/main/java/com/serviceforge/service/PartService.java:287-296`).
- Rate limiting in the `backend`: Not found in source code (searched: "rate", "throttle", "bucket" in `backend/src/main`). The only call cap is the `MCP server` budget.
- Security headers and an audit trail of who changed data: Not found in source code (searched: "X-Frame", "Content-Security", "audit", "Logger" in `backend/src/main`).

## Secrets and configuration

- `backend/src/main/resources/application.properties:1-5` holds application name, port and CORS origin; no credential.
- `SERVICEFORGE_BASE_URL`, `SERVICEFORGE_SCOPE` and `MAX_CALLS` are environment inputs, none a secret (`mcp-server/src/client.ts:4`, `mcp-server/src/index.ts:10-11`).
- Credentials and tokens: Not found in source code (searched: "password", "token", "secret", "api key"); the single "token" hit is an LLM-token comment at `mcp-server/src/budget.ts:1`.

## Personal data exposure (from compliance-map)

Carried forward from `modernization/scan/compliance-map.md:13-30`.

| Id | Field | Exposed to | Evidence |
|---|---|---|---|
| PII-01 | `customerName` | any API caller, UI users, MCP host and model (sanitiser leaves names as is) | `backend/src/main/java/com/serviceforge/model/Job.java:9`, `mcp-server/src/sanitize.ts:7-8` |
| PII-02 | technician `name` | any API caller, UI users, MCP host and model; also inside the 409 conflict message | `backend/src/main/java/com/serviceforge/model/Technician.java:6`, `backend/src/main/java/com/serviceforge/service/TechnicianAvailabilityService.java:76-80` |
| PII-03 | reservation `user` | any API caller; MCP output redacted for email, phone and card patterns only | `backend/src/main/java/com/serviceforge/model/PartReservation.java:19`, `mcp-server/src/sanitize.ts:38-41` |
| PII-04 | reservation `notes` | any API caller; MCP output cleaned of email, card, phone and instruction-like text | `backend/src/main/java/com/serviceforge/model/PartReservation.java:21`, `mcp-server/src/sanitize.ts:44-47` |

Responses are not field-filtered: whole model objects are returned (`backend/src/main/java/com/serviceforge/controller/TechnicianController.java:42-43`). Retention, deletion, consent and data-subject rights: Not found in source code, NEEDS-EVIDENCE (`modernization/scan/compliance-map.md:36-37`). Legal classification is not decided here.

## Prompt-injection surface

Text from the `backend` reaches the model through the `MCP server`. Reservation `notes` and `customerName` are free text entered by callers of an open API, so they are the path by which instruction-like text can reach the model; the sanitiser replaces matches of its eight patterns and prefixes a data header (`mcp-server/src/sanitize.ts:10`, `mcp-server/src/sanitize.ts:19-28`, `mcp-server/src/server.ts:13`). Coverage beyond those patterns was not tested, NEEDS-EVIDENCE.

## Suspected injection

None. Instruction-like strings occur only as sanitiser patterns (`mcp-server/src/sanitize.ts:19-28`).

## Traceability

Every diagram element has a row in the table after the diagram above. Claims in the body carry inline citations. Items marked NEEDS-EVIDENCE are listed under Open questions.

| Claim | Source | Evidence |
|---|---|---|
| No security dependency | `backend/pom.xml:24-38` | three starters only |
| Six open write routes | `backend/src/main/java/com/serviceforge/controller/ReservationController.java:31-45` | mapping lines |
| Scope default read | `mcp-server/src/scope.ts:12` | empty or "read" returns read |
| Confirmation enforced server-side | `mcp-server/src/confirm.ts:13-15` | returns null only when `confirmed === true` |
| CORS hard-coded | `backend/src/main/java/com/serviceforge/ServiceForgeApplication.java:21-23` | string literal origin |

## Open questions

1. NEEDS-EVIDENCE: dependency CVE status for `frontend/package-lock.json`, `mcp-server/package-lock.json` and all Maven dependencies; no scan completed.
2. NEEDS-EVIDENCE: the response body Spring returns for a failed `@Valid` check on `POST /api/jobs` (not run).
3. NEEDS-EVIDENCE: retention, consent and erasure rules for `customerName`, technician `name`, reservation `user` and `notes`.
4. NEEDS-EVIDENCE: effectiveness of the eight injection patterns against real input (no adversarial run recorded).
5. NEEDS-EVIDENCE: behaviour of unsynchronised job booking under concurrent callers (`modernization/analyse/context-map.md:55`).
6. Is the open `backend` intended to be reachable only from localhost? The code states a port and a CORS origin, not a network boundary (`backend/src/main/resources/application.properties:2-5`).
