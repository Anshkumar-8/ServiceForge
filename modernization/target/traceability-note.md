# Traceability note

Chain: legacy file → feature → AC → module → task → story → scenario.

| Legacy file | Feature | ACs | Module (routing table) | Tasks | Stories | Scenarios |
|---|---|---|---|---|---|---|
| `TechnicianAvailabilityService.java` | F1 | F1-a, b, c | backend service (scheduling) | T-06, T-09 | S-01…S-03 | TA-*, BJ-* |
| `PartService.java` | F2, F3, F4 | F2-R1…R35, F3-T1…T11, F4-L1…L14 | backend service (parts) | T-05, T-09 | S-04…S-08 | RP-*, CR-*, LS-* |
| `JobBoardService.java` | F5 | F5-AC10 | backend service (scheduling) | T-07, T-09 | S-09 | JB-10 |
| `MockDataStore.java` | F1, F2 | F2-R19, F3-T10 | backend data | T-04 | S-03, S-04 | BJ-05, RP-15, CR-16 |
| controllers | F1…F5 | endpoint ACs | backend controller | T-09, T-10 | S-11 | EC-* |
| `frontend/src/app/*` | F1, F2, F3, F5 | F5-AC1…AC12, F3-T14, F2-R30 | frontend modules | T-18…T-22 | S-01, S-04, S-07, S-09 | JB-*, RP-22, CR-18, TA-09 |
| `mcp-server/src/*` | F2, F3, F4 | F3-T12, F3-T13 | mcp-server/src | T-14…T-17 | S-10 | MC-* |

## Breaks (links that do not hold)

| ID | Break |
|---|---|
| B-1 | Feature 1 has no numbered ACs; its three DoD clauses are used instead. |
| B-2 | F2-R28 is a whole-suite check, not one scenario. |
| B-3 | F2-R30 and F3-T14 were manual checks; their scenarios (RP-22, CR-18) have no legacy test to port. |
| B-4 | Legacy specs say repeat release is 200 on the status route (F2-R25) and 404 on `DELETE` (F3-T3). Both styles stay (C-3). |
| B-5 | (unused id, kept so later ids stay stable) |
| B-6 | Scenario "parity anchors" marked "map at T-01" name no specific legacy test yet. |
| B-7 | T-AC-1, T-AC-5, T-AC-6 trace to scenarios (DG-*) but to no legacy file. |
| B-8 | `how-it-works` page has no AC in any feature spec; T-22 covers it by task only. |
