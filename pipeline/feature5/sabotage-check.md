Status sabotage check:
The status predicate in JobBoardService.listJobs was temporarily changed from == status to != status.
Targeted test ac54_statusFilterMatchesExactStatus failed with expected 1 but got 2.
The predicate was restored and the targeted test passed.
