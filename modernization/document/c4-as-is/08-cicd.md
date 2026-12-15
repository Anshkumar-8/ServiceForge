# 08 CI/CD

Status: draft

## Summary

Not found in source code: any CI/CD configuration inside the subject (`backend/`, `frontend/`, `mcp-server/`) at tag `legacy-frozen-v1`. Searches attempted within those three directories: `.github/workflows`, `Jenkinsfile`, `.gitlab-ci`, `azure-pipelines`, `.circleci`, `Dockerfile`, `*.yml`, `*.yaml`, `Procfile`, `netlify`, `vercel`, `mvnw`, `.mvn`, `.nvmrc`. Zero matches for every pattern. Automation that exists only in the repository's factory material is out of scope for this as-is description of the application.

What exists inside the subject is a set of per-container build and test commands declared in the manifests. The three containers (backend, Angular frontend, MCP server) each have their own build and test command; no command builds all three.

## Build and test commands as they exist

| Container | Build | Test | Run |
|---|---|---|---|
| backend | Maven with `spring-boot-maven-plugin` | `spring-boot-starter-test` in test scope (the Maven test phase runs it; no test command is stated in the repo, NEEDS-EVIDENCE) | Spring Boot application, `server.port=8080` |
| Angular frontend | `npm run build` = `ng build`, output `dist/serviceforge-frontend`, default configuration `development` | `npm test` = `ng test --watch=false`, Karma + Jasmine, `ChromeHeadless` | `npm start` = `ng serve`; port NEEDS-EVIDENCE (`angular.json` sets none) |
| MCP server | `npm run build` = `tsc`, output `dist` | `npm test` = build, then `node --test` over five compiled test files | `npm start` = `node dist/index.js` |

Lockfiles tracked: `frontend/package-lock.json`, `mcp-server/package-lock.json`. The backend has no Maven wrapper and no lock (the Spring Boot parent pins the dependency set at 3.2.5). The MCP server pins its two runtime dependencies exactly; the frontend uses caret ranges for Angular packages.

```mermaid
flowchart LR
    dev["Developer machine"]
    be["backend"]
    fe["Angular frontend"]
    mcp["MCP server"]
    dev -->|"plugin supports spring-boot:run (pom.xml:40-46); test scope declared at pom.xml:33-37"| be
    dev -->|"npm test / npm start"| fe
    dev -->|"npm test / npm start"| mcp
    mcp -.->|"HTTP at runtime (INFERRED)"| be
    fe -.->|"HTTP at runtime (INFERRED)"| be
```

### Traceability for the build and test diagram

| Element | Source | Evidence |
|---|---|---|
| backend: Spring Boot 3.2.5, Java 17, test starter, plugin | `backend/pom.xml:7-12`, `backend/pom.xml:21`, `backend/pom.xml:33-37`, `backend/pom.xml:42-45`, `backend/pom.xml:40-46` | parent version, `java.version`, test scope (declared at 33-37; the plugin supports `spring-boot:run`), plugin |
| backend: port 8080 | `backend/src/main/resources/application.properties:2` | `server.port` |
| Angular frontend: scripts | `frontend/package.json:5-7` | start, build, test |
| Angular frontend: port | `frontend/package.json:5` | `ng serve` with no port flag; `frontend/angular.json` sets no port; NEEDS-EVIDENCE |
| Angular frontend: output and default configuration | `frontend/angular.json:15`, `frontend/angular.json:33` | `outputPath`, build `defaultConfiguration` |
| Angular frontend: Karma, Jasmine, ChromeHeadless | `frontend/karma.conf.js:4`, `frontend/karma.conf.js:25`, `frontend/angular.json:47-48` | runner and browser |
| MCP server: scripts | `mcp-server/package.json:8-10` | build, start, test |
| MCP server: `tsc` output `dist` | `mcp-server/tsconfig.json:6` | `outDir` |
| MCP server: start | `mcp-server/package.json:9` | `node dist/index.js` |
| mcp to backend arrow (INFERRED) | `mcp-server/src/client.ts:4` | `BASE_URL` defaults to `http://localhost:8080` |
| fe to backend arrow (INFERRED) | `frontend/src/environments/environment.ts:3` | `apiBaseUrl` is `http://localhost:8080/api` |
| No CI element in the diagram | Not found in source code | searches listed in Summary |

## Release, deployment and environments

Not found in source code: artifact publishing, release versioning, deployment targets, environment definitions, infrastructure as code, container images, rollback procedure (searches listed in Summary, plus `docker`, `deploy`, `helm`, `terraform` over tracked file names). The only environment configuration is one `application.properties` with port 8080 and a CORS property for `http://localhost:4200` (`backend/src/main/resources/application.properties:2-5`), and the MCP server default `BASE_URL` (`mcp-server/src/client.ts:4`). Git ignores build output (`.gitignore:2`, `.gitignore:6-7`).

Scan findings touching delivery are carried forward unchanged from `modernization/scan/cve-sast-secrets-report-raw.md` and `modernization/scan/nfr-baseline.md`: no automated dependency, CVE or SAST scan runs in any build. Searched `dependency-check`, `audit`, `snyk`, `spotbugs`, `checkstyle` in `backend/pom.xml`, `frontend/package.json`, `mcp-server/package.json`: no match.

## Traceability

| Claim | Source | Evidence |
|---|---|---|
| No CI/CD files in the subject | `backend/`, `frontend/`, `mcp-server/` file listing | patterns in Summary, zero matches |
| No Maven wrapper | `git ls-tree` search `mvnw`, `.mvn` | no match |
| MCP test list is five compiled files | `mcp-server/package.json:10` | `node --test dist/client.test.js ... dist/budget.test.js` |
| Backend tests exist under `backend/src/test` | `backend/src/test/java/com/serviceforge/service/TechnicianAvailabilityServiceTest.java:1` | representative file of the tracked test classes |
| No dependency or SAST scan in builds | `backend/pom.xml:24-47`, `frontend/package.json:5-7`, `mcp-server/package.json:7-11` | no scan plugin or script |

## Open questions

- Is there a CI/CD system outside this repository (hosted build service, release script held elsewhere)? Nothing in the tree says so. NEEDS-EVIDENCE.
- How are the backend, frontend and MCP server tests intended to run before merge, given no CI configuration exists in the subject? NEEDS-EVIDENCE.
- Which Node.js and Maven versions are expected? Not found in source code (`engines`, `.nvmrc`, `mvnw` absent). NEEDS-EVIDENCE.
