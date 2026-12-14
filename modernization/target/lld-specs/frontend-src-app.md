# LLD: `frontend/src/app` (application shell and routing)

Mode: Rewrite. Container: `Web Frontend` (`target-architecture.md` 4.2). Tasks: T-06 (HUMAN), T-07, T-25, T-27, T-33. Features: F-12 (and F-14 for the origin). Framework gap 5: Angular `AppModule` and router become Vite, React and a hash router.

## Responsibilities

- Replace Angular in `frontend/` in place with a Vite + React + TypeScript (strict) project: remove `angular.json`, `karma.conf.js` and the Angular sources; keep the folder (A-4, T-25).
- Provide `AppShell`: header (logo, "ServiceForge", "Field service management: schedule technicians, reserve parts", links Dashboard, Job Board, How it works with the current one highlighted, three badges) and the route outlet (AC-12.3; `frontend/src/app/app.component.html:1-23`).
- Routing: `#/` dashboard, `#/job-board`, `#/how-it-works`, any other path redirects to the dashboard with no error shown (AC-12.5, AC-12.7; `frontend/src/app/app.module.ts:14-19`, `frontend/src/app/app.module.ts:34-36`). The shell validates no input, stores nothing, has no guard or role (AC-12.2, AC-12.6, AC-12.8).
- Dev server pinned to port 4200 with `strictPort: true` so the backend CORS literal stays valid (ADR-009, C-6).

## API surface

| Item | Signature or content |
|---|---|
| Entry | `src/main.tsx`: `createRoot(document.getElementById('root')!).render(<HashRouter><AppShell/></HashRouter>)`; replaces `frontend/src/main.ts:1-5` |
| `AppShell` | `export function AppShell(): JSX.Element`; renders `<header>` and `<Routes>`: `<Route path="/" element={<DashboardPage/>}/>`, `/job-board` -> `JobBoardPage`, `/how-it-works` -> `HowItWorksPage`, `*` -> `<Navigate to="/" replace/>` |
| Nav links | `NavLink` with an active class on the current route; labels "Dashboard", "Job Board", "How it works" |
| Badges | ADR-018 (open, T-06): if a person confirms, "Java 21 · Spring Boot 3", "React", "MCP dispatcher"; if rejected, the legacy "Java 17 · Spring Boot 3", "Angular 17", "MCP dispatcher" (which would be false for the target). Scenarios `app-navigation.md` AN-IF-CONFIRM and AN-IF-REJECT. This spec does not choose |
| Build scripts (`package.json`) | `build` (`tsc --noEmit && vite build`), `start` (`vite`), `test` (`vitest run`), `lint` (`eslint .`); `npm --prefix frontend` commands in `target-architecture.md` 4.2 |
| Lint rules | ESLint with the TypeScript rules and `react/no-danger` (bans `dangerouslySetInnerHTML`, SEC-6); rule set open (A-6) |

## Data ownership

None. No `localStorage`, no `sessionStorage`, no cookies (AC-12.6). The API base constant lives in `ApiClient` (`frontend-src-app-services.md`), not here. Each screen owns its own React state.

## Internals

- `vite.config.ts`: `server: { port: 4200, strictPort: true }`; `base` default; hash routing is in the router, not the config.
- Styles: the legacy `frontend/src/styles.css` (202 lines) and the component CSS files are carried over as CSS (not CSS-in-JS) so the look is unchanged; the route-active class name is kept.
- `index.html` keeps the document title and root element of `frontend/src/index.html`.
- The shell makes no network call. Failure modes: an unknown hash path redirects (AC-12.7); there is no 404 view.
- Test (T-27, Vitest + React Testing Library): header text and badges per the ADR-018 decision, the three links with active class, each of the four route cases of AC-12.5, unknown path lands on the dashboard.
- Security: the lint rule and `npm audit --audit-level=high` run in the build and the first result is recorded (SEC-1, T-33, T-AC-8).

## Integration

- Hosts `frontend-src-app-dashboard.md`, `frontend-src-app-job-board.md`, `frontend-src-app-how-it-works.md`. Calls nothing itself.
- Backend origin: `http://localhost:4200` must stay the dev origin (`com-serviceforge.md`).
