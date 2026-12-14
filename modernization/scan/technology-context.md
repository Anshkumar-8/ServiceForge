# Technology context

Status: draft

Evidence tier: tier-1 (manifest and source reads). Versions marked "resolved" come from `modernization/scan/dependency-map-raw.md`.

## Detected stacks

| Stack | Version | Evidence |
|---|---|---|
| Java language level | 17 | `backend/pom.xml:21` |
| Spring Boot (parent POM) | 3.2.5 | `backend/pom.xml:7-12` |
| Spring MVC (`spring-boot-starter-web`) | version managed by the parent BOM, not resolved offline | `backend/pom.xml:25-28` |
| Bean validation (`spring-boot-starter-validation`) | managed by the parent BOM, not resolved offline | `backend/pom.xml:29-32` |
| Maven build with `spring-boot-maven-plugin` | not pinned in the POM | `backend/pom.xml:40-46` |
| Angular | 17.3.12 resolved (declared `^17.3.0`) | `frontend/package.json:14` |
| TypeScript (frontend) | 5.4.5 resolved (declared `~5.4.2`) | `frontend/package.json:34` |
| RxJS / zone.js | 7.8.2 / 0.14.10 resolved | `frontend/package.json:19-21` |
| Frontend test runner | Karma 6.4.4 with Jasmine 4.6.1 | `frontend/package.json:28-29` |
| Node MCP server (ES modules, TypeScript) | TypeScript 5.9.3 resolved (declared `^5.6.0`) | `mcp-server/package.json:6`, `mcp-server/package.json:18` |
| MCP SDK | 1.32.2 (exact pin) | `mcp-server/package.json:13` |
| zod | 3.25.76 (exact pin) | `mcp-server/package.json:14` |
| MCP server test runner | Node built-in `node --test` after `tsc` | `mcp-server/package.json:10` |

Runtime settings: the backend listens on port 8080 (`backend/src/main/resources/application.properties:2`); the frontend calls `http://localhost:8080/api` (`frontend/src/environments/environment.ts:3`); the MCP server defaults to `http://localhost:8080` and can be redirected with `SERVICEFORGE_BASE_URL` (`mcp-server/src/client.ts:4`).

## Repository shape

Three independent projects in one repository, each with its own manifest and no shared build:

- `backend/` is a Maven project, package-by-layer under `backend/src/main/java/com/serviceforge/`: `controller` (4 classes), `data` (1), `dto` (6), `model` (6), `service` (8), plus `ServiceForgeApplication.java`. Counts are from the "Every file" table in `modernization/scan/source-inventory-raw.md`.
- `frontend/` is an Angular CLI project (`frontend/angular.json`) with NgModule-style declarations, not standalone components (`frontend/src/app/app.module.ts:21-29`).
- `mcp-server/` is a Node package (`"type": "module"`, `mcp-server/package.json:6`) built with `tsc` to `dist/`.

Not found in source code (searched: file names matching Dockerfile, docker-compose, `.github/workflows` content, Jenkinsfile and `*.yml` / `*.yaml` under `backend/`, `frontend/`, `mcp-server/` at the tag): no container, CI or infrastructure-as-code files exist inside the subject. A `.github/` folder exists at the repository root but is part of the factory, outside the subject.

## Components

| Component | What it is | Evidence |
|---|---|---|
| REST API | 15 request-mapping annotations across `TechnicianController`, `JobController`, `DispatchController`, `ReservationController` | `backend/src/main/java/com/serviceforge/controller/DispatchController.java:44-175`, `backend/src/main/java/com/serviceforge/controller/ReservationController.java:31-45` |
| In-memory data store | seeded lists of technicians, jobs and parts; no database | `backend/src/main/java/com/serviceforge/data/MockDataStore.java:18-54` |
| Parts reservation service | reservation list held inside the service, guarded by one lock | `backend/src/main/java/com/serviceforge/service/PartService.java:39-41` |
| Rule-based reservation critic | local rule check, not an AI model | `backend/src/main/java/com/serviceforge/service/DefaultReservationCritic.java:10-13` |
| Angular screens | dashboard, job board and how-it-works routes; the dashboard embeds the calendar and parts components | `frontend/src/app/app.module.ts:14-19`, `frontend/src/app/dashboard/dashboard.component.html:10`, `frontend/src/app/dashboard/dashboard.component.html:21` |
| MCP dispatcher server | six tools over stdio, read scope by default | `mcp-server/src/server.ts:44-183`, `mcp-server/src/scope.ts:10-15` |

The 15 count is the number of Get, Post, Put, Delete and Patch mapping annotations found by search in `backend/src/main`; it is a lead to confirm in Phase 2, not a census figure.

## Adapter chosen

Phase 1 uses two deterministic adapters, as named in the raw dependency map: a Maven adapter for `backend/pom.xml` and an npm adapter for `frontend/package.json` and `mcp-server/package.json` (with their lock files for resolved versions). No NuGet, pip, Go, Cargo or Gradle manifest is present (`modernization/scan/dependency-map-raw.md`, header line). Language classification in the census is by file extension.

## Detection status

| Stack | Status | Deciding evidence |
|---|---|---|
| Spring Boot | confirmed | `backend/pom.xml:9-10` |
| Angular | confirmed | `frontend/package.json:14` |
| Node MCP server | confirmed | `mcp-server/package.json:13` |
| Maven-managed starter versions | partial | declared with no version at `backend/pom.xml:27`, `backend/pom.xml:31`, `backend/pom.xml:35`; resolution needs the parent BOM and was not possible offline |
| Database / persistence library | unknown | Not found in source code (searched: "jdbc", "jpa", "hibernate", "datasource" in `backend/pom.xml` and `backend/src/main`); data is in-memory per `backend/src/main/java/com/serviceforge/data/MockDataStore.java:19-21` |
| Authentication framework | unknown | Not found in source code (searched: "spring-security", "authenticat", "bearer", "password" in `backend/`, `frontend/src/app`, `mcp-server/src`) |

## Suspected injection

None logged for this document.
