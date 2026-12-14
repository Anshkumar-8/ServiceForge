# Feature stories

Status: draft. Each story names the legacy ACs it must preserve. AC IDs are feature-prefixed (`F2-R19`, `F3-T10`, `F4-L1`, `F5-AC3`); Feature 1 uses its three DoD clauses `F1-a/b/c`.

| Story | As a… I want… | ACs | Tasks | Scenario file |
|---|---|---|---|---|
| S-01 | dispatcher, to see technicians and their jobs | F1-b | T-06, T-09, T-20 | `technician-availability.md` |
| S-02 | dispatcher, to check a time slot's availability with the 45-minute buffer | F1-c | T-06, T-09 | `technician-availability.md` |
| S-03 | dispatcher, to book a job without double-booking, even under concurrent requests | F1-a, F1-c, T-AC-2 | T-06, T-09, T-20 | `technician-availability.md` |
| S-04 | dispatcher, to reserve parts for a job, all-or-nothing | F2-R1…R19, R26, R27 | T-05, T-09, T-19 | `reserve-part.md` |
| S-05 | integrator, to reserve a part by sku | F2-R31…R35 | T-05, T-09 | `reserve-part.md` |
| S-06 | dispatcher, to confirm a held reservation | F2-R20…R23 | T-05, T-09, T-19 | `confirm-release-reservation.md` |
| S-07 | dispatcher, to release a reservation and see stock return | F2-R24, R25, F3-T1…T14 | T-05, T-09, T-19 | `confirm-release-reservation.md` |
| S-08 | dispatcher, to list low-stock parts | F4-L1…L14 | T-05, T-09 | `low-stock.md` |
| S-09 | dispatcher, to view and filter the job board | F5-AC1…AC12 | T-07, T-09, T-21 | `job-board.md` |
| S-10 | AI assistant, to use read and (in dispatch scope) write tools safely | F3-T12, F3-T13, T-AC-4 | T-14…T-17 | `dispatcher-mcp.md` |
| S-11 | client, to get one consistent error shape | F2-R29, C-1 | T-10 | `error-contract.md` |
| S-12 | compliance owner, to know names never reach logs | T-AC-3 | T-12, T-13 | `pii-compliance.md` |
| S-13 | operator, to build, scan and run each container | T-AC-5, T-AC-6 | T-02, T-23, T-24 | `delivery-gates.md` |
