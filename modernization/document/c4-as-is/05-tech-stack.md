# 05 Technology

Status: draft

Evidence tier: tier-1 (manifest and lock reads; graph facts from `modernization/analyse/code-graph-raw.md`). Subject: `backend/`, `frontend/`, `mcp-server/` at tag `legacy-frozen-v1`.

## Summary

The system is three independent projects with no shared build. The **backend** is Java 17 on Spring Boot 3.2.5 built with Maven (`backend/pom.xml:7-12`, `backend/pom.xml:21`). The **Angular frontend** is Angular 17.3.12 with TypeScript 5.4.5 (`frontend/package.json:14`, `frontend/package.json:34`). The **MCP server** is a Node ES-module package in TypeScript using the MCP SDK 1.32.2 and zod 3.25.76, both exact pins (`mcp-server/package.json:5`, `mcp-server/package.json:13-14`). There is no database, no security framework and no CI configuration inside the subject (searches below). Backend starter versions are managed by the Spring Boot parent BOM and were not resolved offline (NEEDS-EVIDENCE).

## Technology by container

Container names follow `modernization/analyse/context-map.md` and `modernization/scan/technology-context.md`: backend, Angular frontend, MCP server.

```mermaid
flowchart LR
  FE["Angular frontend<br/>Angular 17.3.12 / TypeScript 5.4.5"]
  BE["backend<br/>Java 17 / Spring Boot 3.2.5"]
  MCP["MCP server<br/>Node ES modules / TypeScript / MCP SDK 1.32.2"]
  FE -->|"HTTP, INFERRED"| BE
  MCP -->|"HTTP, EXTRACTED path literal"| BE
```

| Element | Source | Evidence |
|---|---|---|
| backend: Java 17 | `backend/pom.xml:21` | `<java.version>17</java.version>` |
| backend: Spring Boot 3.2.5 | `backend/pom.xml:7-12` | parent `spring-boot-starter-parent` version 3.2.5 |
| Angular frontend: Angular 17.3.12 | `frontend/package-lock.json:483-484`, `frontend/package.json:14` | lock resolves `@angular/core` to 17.3.12, declared `^17.3.0` |
| Angular frontend: TypeScript 5.4.5 | `frontend/package-lock.json:11909-11910`, `frontend/package.json:34` | declared `~5.4.2` |
| MCP server: MCP SDK 1.32.2 | `mcp-server/package.json:13`, `mcp-server/package-lock.json:31-32` | exact pin |
| MCP server: Node ES modules, `tsc` build | `mcp-server/package.json:5`, `mcp-server/package.json:8` | `"type": "module"`, `"build": "tsc"` |
| Arrow Angular frontend to Backend (INFERRED) | `frontend/src/environments/environment.ts:3` | `apiBaseUrl: 'http://localhost:8080/api'`; nine HTTP edges in `modernization/analyse/code-graph-raw.md` |
| Arrow MCP server to Backend (EXTRACTED) | `mcp-server/src/client.ts:4`, `mcp-server/src/server.ts:58` | default `http://localhost:8080`; tool ends in `callBackend` with a path literal |

## backend

| Item | Declared | Resolved | Evidence |
|---|---|---|---|
| Language level | Java 17 | JDK in use not recorded (NEEDS-EVIDENCE) | `backend/pom.xml:21` |
| Framework parent | Spring Boot 3.2.5 | 3.2.5 | `backend/pom.xml:7-12` |
| `spring-boot-starter-web` | managed by parent BOM | not resolved offline | `backend/pom.xml:25-28` |
| `spring-boot-starter-validation` | managed by parent BOM | not resolved offline | `backend/pom.xml:29-32` |
| `spring-boot-starter-test` (scope test) | managed by parent BOM | not resolved offline | `backend/pom.xml:33-37` |
| Build plugin `spring-boot-maven-plugin` | not pinned in the POM | inherited from parent | `backend/pom.xml:40-46` |
| Artifact | `com.serviceforge:serviceforge-backend:0.1.0` | n/a | `backend/pom.xml:14-16` |
| Listening port | 8080 | n/a | `backend/src/main/resources/application.properties:2` |

- Lock file: Not found in source code (searched: `*.lock`, `build.gradle` under `backend/`); only `backend/pom.xml` declares dependencies.
- Persistence: Not found in source code (searched: "jdbc", "jpa", "hibernate", "datasource" in `backend/pom.xml` and `backend/src/main`). Data is held in memory (`backend/src/main/java/com/serviceforge/data/MockDataStore.java:18-27`).
- Security framework: Not found in source code (searched: "spring-security", "authenticat", "@PreAuthorize" in `backend/pom.xml`, `backend/src`).
- Test tooling: only the Spring Boot test starter is declared (`backend/pom.xml:33-37`); test classes live under `backend/src/test/java/com/serviceforge/controller` and `backend/src/test/java/com/serviceforge/service`. The concrete test engine and mocking library come from the BOM and were not resolved (NEEDS-EVIDENCE).
- Build tool: Maven with the Spring Boot plugin (`backend/pom.xml:40-46`). No Maven wrapper is present (Not found in source code; searched: `mvnw` in `backend/`).

## Angular frontend

| Item | Declared | Resolved | Evidence |
|---|---|---|---|
| `@angular/core` (with animations, common, compiler, forms, platform-browser, platform-browser-dynamic, router) | `^17.3.0` | 17.3.12 | `frontend/package.json:11-18`, `frontend/package-lock.json:483-484` |
| `rxjs` | `~7.8.0` | 7.8.2 | `frontend/package.json:19`, `frontend/package-lock.json:10570-10571` |
| `tslib` | `^2.3.0` | 2.9.1 | `frontend/package.json:20` |
| `zone.js` | `~0.14.4` | 0.14.10 | `frontend/package.json:21`, `frontend/package-lock.json:13160-13161` |
| `typescript` (dev) | `~5.4.2` | 5.4.5 | `frontend/package.json:34`, `frontend/package-lock.json:11909-11910` |
| `@angular/cli`, `@angular-devkit/build-angular`, `@angular/compiler-cli` (dev) | `^17.3.0` | 17.3.17, 17.3.17, 17.3.12 | `frontend/package.json:24-26` |
| `karma` / `jasmine-core` (dev) | `~6.4.0` / `~4.6.0` | 6.4.4 / 4.6.1 | `frontend/package.json:28-29`, `frontend/package-lock.json:7843-7844` |
| Build | builder `@angular-devkit/build-angular:browser`, output `dist/serviceforge-frontend` | n/a | `frontend/angular.json:13-15` |
| Dev server | `@angular-devkit/build-angular:dev-server` | n/a | `frontend/angular.json:36` |
| Test runner | `@angular-devkit/build-angular:karma` | n/a | `frontend/angular.json:48` |
| Compiler options | `strict: true`, target and module ES2022 | n/a | `frontend/tsconfig.json:5`, `frontend/tsconfig.json:15-16` |

- Module style: NgModule declarations, bootstrapped with `bootstrapModule(AppModule)`, not standalone components (`frontend/src/main.ts:4`, `frontend/src/app/app.module.ts:21`).
- HTTP client: Angular `HttpClientModule` (`frontend/src/app/app.module.ts:3`, `frontend/src/app/app.module.ts:32`). The API base URL is a build-time environment constant (`frontend/src/environments/environment.ts:3`).
- npm scripts: `start` = `ng serve`, `build` = `ng build`, `test` = `ng test --watch=false` (`frontend/package.json:5-7`). No lint script exists (Not found in source code; searched: "lint" in `frontend/package.json`, `frontend/angular.json`).
- Test browser: Karma loads `karma-chrome-launcher` (`frontend/karma.conf.js:7`).

## MCP server

| Item | Declared | Resolved | Evidence |
|---|---|---|---|
| `@modelcontextprotocol/sdk` | 1.32.2 (exact) | 1.32.2 | `mcp-server/package.json:13`, `mcp-server/package-lock.json:31-32` |
| `zod` | 3.25.76 (exact) | 3.25.76 | `mcp-server/package.json:14`, `mcp-server/package-lock.json:1244-1245` |
| `typescript` (dev) | `^5.6.0` | 5.9.3 | `mcp-server/package.json:18`, `mcp-server/package-lock.json:1184-1185` |
| `@types/node` (dev) | `^22.0.0` | 22.20.7 | `mcp-server/package.json:17`, `mcp-server/package-lock.json:71-72` |
| Module system | ES modules, `NodeNext` | n/a | `mcp-server/package.json:5`, `mcp-server/tsconfig.json:4-5` |
| Compiler options | target ES2022, `strict: true`, output `dist` | n/a | `mcp-server/tsconfig.json:3`, `mcp-server/tsconfig.json:6-8` |
| Scripts | `build` = `tsc`; `start` = `node dist/index.js`; `test` = `npm run build && node --test dist/client.test.js dist/scope.test.js dist/confirm.test.js dist/sanitize.test.js dist/budget.test.js` | n/a | `mcp-server/package.json:8-10` |

- Node engine: the package declares no `engines` field (Not found in source code; searched: "engines" in `mcp-server/package.json`). The SDK in the lock file declares `node >=18` (`mcp-server/package-lock.json:55-57`); its transitive dependency `@hono/node-server` declares `node >=20` (`mcp-server/package-lock.json:24-26`).
- Configuration through environment: `SERVICEFORGE_BASE_URL` (default `http://localhost:8080`), `SERVICEFORGE_SCOPE`, `MAX_CALLS` (`mcp-server/src/client.ts:4`, `mcp-server/src/index.ts:10-11`).
- Test runner: Node's built-in `node --test` after `tsc` (`mcp-server/package.json:10`).

## Cross-project facts

- No shared build: three manifests (`backend/pom.xml`, `frontend/package.json`, `mcp-server/package.json`) and no root workspace manifest inside the subject.
- Container, CI and infrastructure files: Not found in source code (searched: Dockerfile, docker-compose, Jenkinsfile, `*.yml`, `*.yaml` under `backend/`, `frontend/`, `mcp-server/`; recorded in `modernization/scan/technology-context.md`, Repository shape).
- Dependency CVE status: NEEDS-EVIDENCE. The recorded npm audits did not complete and Maven dependencies were not scanned; the zero count in `modernization/scan/cve-sast-secrets-report.md` is not a clean bill of health. SAST (regex fallback) reported 0 findings and the secrets scan 0 findings, with the limits stated in that report.
- Version drift between projects: TypeScript is 5.4.5 in the Angular frontend and 5.9.3 in the MCP server (`frontend/package-lock.json:11909-11910`, `mcp-server/package-lock.json:1184-1185`).

## Traceability

The diagram's traceability table follows the diagram above. Additional claims:

| Claim | Source | Evidence |
|---|---|---|
| Three projects, no shared build | `backend/pom.xml:1-5`, `frontend/package.json:1-2`, `mcp-server/package.json:1-2` | three separate manifests |
| 15 REST routes served by the Backend | `modernization/analyse/code-graph.md:27-41` | route table |
| Exact pins only in the MCP server | `mcp-server/package.json:13-14` | no range prefix |
| Backend CORS origin hard-coded | `backend/src/main/java/com/serviceforge/ServiceForgeApplication.java:21-23` | literal in code (see context map) |

## Open questions

- Resolved versions of the Spring Boot starters, the test engine and mocking library: NEEDS-EVIDENCE (needs the parent BOM resolved online or an effective POM).
- JDK distribution and Node runtime versions used when the tag was built: NEEDS-EVIDENCE (no version-pin file or CI file found).
- Dependency CVE status for all three projects: NEEDS-EVIDENCE (scan did not complete).
