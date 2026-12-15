# LLD: `com.serviceforge` (application root)

Mode: Lift-and-shift (`complexity-routing-table.md`, row `com.serviceforge`). Container: `Backend API` (`target-architecture.md` 4.1). Tasks: T-07, T-08, T-13, T-35. Features: F-14. Class legend: `Confirmed fact` cites an E1 document or `path:L`; `Target intention` has no citation; `ASSUMPTION` is a gap in the inputs.

## Responsibilities

- Start the Spring Boot application with application name `serviceforge-backend` on port 8080 (AC-14.1; `backend/src/main/resources/application.properties:1-2`). Confirmed fact.
- Register the CORS rule for `/api/**`: origin `http://localhost:4200` only, methods GET, POST, PUT, DELETE, OPTIONS (AC-14.6; `backend/src/main/java/com/serviceforge/ServiceForgeApplication.java:16-26`). Confirmed fact.
- Own the build line: Java 21 and a Spring Boot 3.x parent, Maven, same three starters (`backend/pom.xml:24-38`). Target intention (ADR-002; exact version is ASSUMPTION A-5, fixed by T-07 and recorded per T-AC-2).
- No settings are validated and no start-up error handling exists beyond the framework (AC-14.2, AC-14.5); none is added. Confirmed fact for the absence, Target intention for keeping it.

## API surface

| Member | Signature | Behaviour |
|---|---|---|
| Entry point | `public static void main(String[] args)` | `SpringApplication.run(ServiceForgeApplication.class, args)`; unchanged (`ServiceForgeApplication.java:12-14`) |
| CORS bean | `@Bean public WebMvcConfigurer corsConfigurer()` | `addCorsMappings(CorsRegistry)`: `registry.addMapping("/api/**").allowedOrigins("http://localhost:4200").allowedMethods("GET","POST","PUT","DELETE","OPTIONS")` (ADR-009). The origin is a literal; the property `serviceforge.cors.allowed-origin` is not read and is not carried (X7, `application.properties:4-5`) |
| Properties | `spring.application.name=serviceforge-backend`, `server.port=8080` | only these two lines are kept (NFR-11) |

No HTTP route is owned here. The page count is zero (AC-14.3).

## Data ownership

None. The seed belongs to `com.serviceforge.data` (see `com-serviceforge-data.md`); this module only triggers it through component scanning. The artifact coordinates `com.serviceforge:serviceforge-backend:0.1.0` are unchanged (`backend/pom.xml`, `target-architecture.md` section 5, Versioning).

## Internals

- `pom.xml` changes (T-13): `<java.version>21</java.version>`; parent `spring-boot-starter-parent` moved to the version pinned by T-07; dependencies `spring-boot-starter-web`, `spring-boot-starter-validation`, `spring-boot-starter-test` (test scope) unchanged; plugins added: `maven-checkstyle-plugin` (T-35, rule set open, A-6) and `org.owasp:dependency-check-maven` (ADR-016). No Maven wrapper, no Actuator, no persistence dependency (ADR-005, ADR-017).
- Logging (ADR-017): an SLF4J `Logger` writes one start-up line (component, level) and nothing that holds `customerName`, technician `name`, `user`, `notes` or a request body. Target intention.
- Validation: none at start-up. Error contract: none owned here. Concurrency: none; the bean is stateless.
- The 0 percent test score in the routing table is a name-match artefact (`complexity-routing-table.md`); AC-14.6 needs a context that loads this class, because every baseline backend test uses `MockMvcBuilders.standaloneSetup`, which does not load `corsConfigurer` (`modernization/document/test-baseline/gap-scenarios.md`, Grounding). The new test is `@SpringBootTest` + `MockMvc` sending `Origin: http://localhost:4200` and `Origin: http://example.com` (scenario `service-startup.md` SS-05). It is not part of the lock.

## Integration

- Inbound: browser origin `http://localhost:4200` (the `Web Frontend` dev server is pinned to 4200 with a strict port, T-25, C-6).
- Outbound: none; the backend calls no external service (`target-architecture.md` section 3).
- Depends on: `com.serviceforge.data` (seed, component scan), all controllers (route registration).
- Parity: `parity/run.mjs` replays an `OPTIONS` pre-flight and a `GET` with each origin against the legacy and the target and diffs the `Access-Control-Allow-*` headers (`target-test-strategy.md`, Equivalence harness).
- Conflict carried forward: the E1 NFR baseline text says four CORS methods; the code lists five; the target follows the code (C-5).
