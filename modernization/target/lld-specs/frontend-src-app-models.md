# LLD: `frontend/src/app/models`

Mode: Rewrite with compliance review (rule-forced by `job.model.ts` and `job-board.model.ts`, which carry `customerName`); effort is a copy and review. Container: `Web Frontend`. Tasks: T-26. Features: F-1, F-4 (also used by F-5 to F-10). Framework gap 2.

## Responsibilities

- Hold the TypeScript types that describe the backend JSON: `Technician`, `Job`, `JobStatus`, `BookJobRequest`, `JobBoardRow`, `Part`, `PartReservation` (`frontend/src/app/models/*.ts`). Types only, no runtime code.
- Carry over verbatim; the four legacy files become `src/models/technician.ts`, `job.ts`, `job-board.ts`, `part.ts` (names are a Target intention; the contents are not).

## API surface

| Type | Definition (from the legacy files) |
|---|---|
| `JobStatus` | `'SCHEDULED' \| 'COMPLETED' \| 'CANCELLED'` |
| `Technician` | `{ id: number; name: string; region: string }` |
| `Job` | `{ id: number; technicianId: number; customerName: string; startTime: string; endTime: string; status: JobStatus }` (times are ISO local date-time strings) |
| `BookJobRequest` | `{ technicianId: number; customerName: string; startTime: string; endTime: string }` |
| `JobBoardRow` | `{ id: number; customerName: string; technicianName: string; startTime: string; endTime: string; status: JobStatus }`; no `technicianId` (AC-4.1, ADR-011 does not add one) |
| `Part` | `{ sku: string; name: string; quantityOnHand: number; available: number }` (the legacy omits `id` and `stock`; the screen does not use them) |
| `PartReservation` | `{ id: number; sku: string; jobId: number; quantity: number; status?: string }`; the screen renders only these five and not `user` or `notes` (ADR-010; `frontend/src/app/models/part.model.ts:8-14`) |

Extra backend fields (`id`, `stock` on parts; `partId`, `user`, `notes`, `requestId`, `createdAt`, `decisionReason` on reservations) are ignored by the types as in the legacy; they are not added so the UI keeps not rendering PII-03 and PII-04.

## Data ownership

None. The types name PII-bearing fields (`customerName`, technician `name`) but hold no value.

## Internals

- `strict` TypeScript; no `any`. No runtime validators here; the one runtime shape check is `isJobBoardRows` in `frontend-src-app-job-board.md` (AC-4.7).
- Validation, error contract, concurrency: none.
- Test: a compile-time check (`tsc --noEmit` in `npm --prefix frontend run build`) is the proof that the screens use the types as before; JSON field agreement with the backend is proved by the harness diff of response bodies.

## Integration

- Imported by `frontend-src-app-services.md` (`ApiClient` return types) and the three screens. Mirrors `com-serviceforge-dto.md` and `com-serviceforge-model.md` by hand, with no code generation.
