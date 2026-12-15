# Dependency map

Status: draft

Source of the table: `modernization/scan/dependency-map-raw.md` (deterministic, tag `legacy-frozen-v1`). Declared and resolved versions are copied from it; each row cites the manifest line.

## Ecosystems

| Ecosystem | Manifests | Declared | Evidence |
|---|---|---|---|
| Maven | 1 (`backend/pom.xml`) | 4 | `backend/pom.xml:9-37` |
| npm | 2 (`frontend/package.json`, `mcp-server/package.json`) | 26 (22 frontend, 4 MCP server) | `frontend/package.json:10-35`, `mcp-server/package.json:12-19` |

Total 30 declared. Not present at this checkpoint: NuGet, pip, Go, Cargo, Gradle (raw report header). Transitive dependencies are not listed; the two lock files carry them (`frontend/package-lock.json`, `mcp-server/package-lock.json`).

## Declared dependencies

Maven (`backend/pom.xml`):

| Dependency | Scope | Evidence |
|---|---|---|
| `org.springframework.boot:spring-boot-starter-parent` | parent | `backend/pom.xml:9` |
| `org.springframework.boot:spring-boot-starter-web` | compile | `backend/pom.xml:27` |
| `org.springframework.boot:spring-boot-starter-validation` | compile | `backend/pom.xml:31` |
| `org.springframework.boot:spring-boot-starter-test` | test | `backend/pom.xml:35` |

npm, frontend (`frontend/package.json`):

| Dependency | Scope | Evidence |
|---|---|---|
| `@angular/animations` | runtime | `frontend/package.json:11` |
| `@angular/common` | runtime | `frontend/package.json:12` |
| `@angular/compiler` | runtime | `frontend/package.json:13` |
| `@angular/core` | runtime | `frontend/package.json:14` |
| `@angular/forms` | runtime | `frontend/package.json:15` |
| `@angular/platform-browser` | runtime | `frontend/package.json:16` |
| `@angular/platform-browser-dynamic` | runtime | `frontend/package.json:17` |
| `@angular/router` | runtime | `frontend/package.json:18` |
| `rxjs` | runtime | `frontend/package.json:19` |
| `tslib` | runtime | `frontend/package.json:20` |
| `zone.js` | runtime | `frontend/package.json:21` |
| `@angular-devkit/build-angular` | dev | `frontend/package.json:24` |
| `@angular/cli` | dev | `frontend/package.json:25` |
| `@angular/compiler-cli` | dev | `frontend/package.json:26` |
| `@types/jasmine` | dev | `frontend/package.json:27` |
| `jasmine-core` | dev | `frontend/package.json:28` |
| `karma` | dev | `frontend/package.json:29` |
| `karma-chrome-launcher` | dev | `frontend/package.json:30` |
| `karma-coverage` | dev | `frontend/package.json:31` |
| `karma-jasmine` | dev | `frontend/package.json:32` |
| `karma-jasmine-html-reporter` | dev | `frontend/package.json:33` |
| `typescript` | dev | `frontend/package.json:34` |

npm, MCP server (`mcp-server/package.json`):

| Dependency | Scope | Evidence |
|---|---|---|
| `@modelcontextprotocol/sdk` | runtime | `mcp-server/package.json:13` |
| `zod` | runtime | `mcp-server/package.json:14` |
| `@types/node` | dev | `mcp-server/package.json:17` |
| `typescript` | dev | `mcp-server/package.json:18` |

## Pinned versions

| Dependency | Declared | Resolved | Evidence |
|---|---|---|---|
| Spring Boot parent | 3.2.5 | 3.2.5 | `backend/pom.xml:10` |
| Spring Boot starters (web, validation, test) | managed by parent BOM | not resolved offline | `backend/pom.xml:27`, `backend/pom.xml:31`, `backend/pom.xml:35` |
| Angular packages (8 runtime, 3 dev) | `^17.3.0` | 17.3.12 (`@angular/cli` and `@angular-devkit/build-angular`: 17.3.17) | `frontend/package.json:11-18`, `frontend/package.json:24-26` |
| `rxjs` | `~7.8.0` | 7.8.2 | `frontend/package.json:19` |
| `tslib` | `^2.3.0` | 2.9.1 | `frontend/package.json:20` |
| `zone.js` | `~0.14.4` | 0.14.10 | `frontend/package.json:21` |
| `@types/jasmine` | `~4.3.0` | 4.3.6 | `frontend/package.json:27` |
| `jasmine-core` | `~4.6.0` | 4.6.1 | `frontend/package.json:28` |
| `karma` | `~6.4.0` | 6.4.4 | `frontend/package.json:29` |
| `karma-chrome-launcher` | `~3.2.0` | 3.2.0 | `frontend/package.json:30` |
| `karma-coverage` | `~2.2.0` | 2.2.1 | `frontend/package.json:31` |
| `karma-jasmine` | `~5.1.0` | 5.1.0 | `frontend/package.json:32` |
| `karma-jasmine-html-reporter` | `~2.1.0` | 2.1.0 | `frontend/package.json:33` |
| `typescript` (frontend) | `~5.4.2` | 5.4.5 | `frontend/package.json:34` |
| `@modelcontextprotocol/sdk` | 1.32.2 exact | 1.32.2 | `mcp-server/package.json:13` |
| `zod` | 3.25.76 exact | 3.25.76 | `mcp-server/package.json:14` |
| `@types/node` | `^22.0.0` | 22.20.7 | `mcp-server/package.json:17` |
| `typescript` (MCP server) | `^5.6.0` | 5.9.3 | `mcp-server/package.json:18` |

BOM-managed Maven versions that could not be resolved: `spring-boot-starter-web`, `spring-boot-starter-validation`, `spring-boot-starter-test`. Their versions follow from parent 3.2.5 but no Maven resolution ran, so the transitive Maven tree is unknown (NEEDS-EVIDENCE).

## Observations

- Backend has no dependency outside the Spring Boot starters; there is no database driver, security library or logging library declared (`backend/pom.xml:24-38`).
- The Maven build declares no version for `spring-boot-maven-plugin` itself; it inherits it from the parent (`backend/pom.xml:42-45`).
- The frontend uses caret and tilde ranges, so installs can drift without a lock file; the MCP server pins its two runtime dependencies exactly (`mcp-server/package.json:13-14`).
- The two `typescript` entries are different minor lines (5.4.x frontend, 5.9.x MCP server) because each project has its own manifest (`frontend/package.json:34`, `mcp-server/package.json:18`).
- The frontend ships Angular 17.x and the backend Spring Boot 3.2.x; no end-of-support date appears anywhere in the repository (NEEDS-EVIDENCE; searched "end of life", "EOL", "support until" in `backend/pom.xml`, `frontend/package.json`, `mcp-server/package.json`).

## Suspected injection

None logged for this document.
