# User preferences (E2 Step 1)

Source: the orchestrator's brief for E2 Step 1, iteration 1, dated 2026-12-14. The first block is recorded verbatim; nothing was added to it. The target stack is also stated in `modernization/README.md` ("Target stack (E2)") and in `modernization/specify/scope-decision.md` item 6; the brief and those two documents agree.

## Preferences (verbatim from the brief)

> migrate the backend from Java 17 to Java 21 (Spring Boot 3.x line, keep Maven); replace the Angular frontend with React (TypeScript, Vite); keep the Node MCP server (mcp-server/) with upgraded dependencies; keep it a mock/in-memory system with no real database (project rule in AGENTS.md: a database needs a recorded decision); behaviour must stay 1:1 with the E1 feature catalog (118 ACs) and the 163-test regression baseline; the 13 Karma specs are not in the baseline. No enterprise guidelines were supplied: use generic guardrails and say so.

## Replicate-or-fix instruction (verbatim from the brief)

> Known E1 leads the target must decide on explicitly (do not silently fix or drop): no auth on the six write routes; unused CORS property vs hard-coded CORS (five methods incl. PUT with no PUT route); unsynchronised job booking vs locked reservations; GET /api/reservations exposing user and notes; MCP tool text referring to a technicianId field that job rows lack; confirm of a critic-rejected reservation still showing 'Confirmed'; idempotency memory not cleared by DELETE. Replicate-or-fix must be an ADR each, defaulting to replicate (fidelity) unless E1 evidence says otherwise.

## What was not supplied

| Item | Status |
|---|---|
| Hosting, cloud, region, deployment topology | Not supplied. Nothing is assumed beyond what the legacy has (local processes; `modernization/scan/nfr-baseline.md` NFR-23 is NEEDS-EVIDENCE). |
| Enterprise guidelines | Not supplied. `guardrails.md` holds five generic guardrails, each tagged ASSUMPTION. |
| Latency, throughput, availability targets | Not supplied. The NFR baseline holds none (NFR-12 to NFR-14 are NEEDS-EVIDENCE). |
| Authentication or authorisation requirement | Not supplied. The legacy has none (`modernization/scan/nfr-baseline.md` NFR-19). |
| Exact versions of Spring Boot, React, Vite, Node | Not supplied. The brief fixes lines (Java 21, Spring Boot 3.x, Maven, React with TypeScript, Vite), not versions. Versions are an open assumption (A-5 in `target-architecture.md` section 8). |

## How the preferences are used

| Preference | Where it lands |
|---|---|
| Java 21, Spring Boot 3.x, Maven | `target-architecture.md` section 4 (`Backend API`), ADR-002 |
| React, TypeScript, Vite replacing Angular | section 4 (`Web Frontend`), ADR-003 |
| Node MCP server kept, dependencies upgraded | section 4 (`MCP Server`), ADR-004 |
| In-memory, no real database | section 4 (`In-Memory Store`), ADR-005 |
| 1:1 with 118 ACs and the 163-test baseline | ADR-014 (parity proof), section 9 coverage table; every deviation is its own ADR (011, 015, 017, 018) |
| Known leads decided explicitly | ADR-007 to ADR-013 |
