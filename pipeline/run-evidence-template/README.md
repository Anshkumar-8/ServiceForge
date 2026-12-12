# Private orchestration run evidence

This template is copied by `bash pipeline/start-run.sh <feature-number> <feature-slug>` into:

```text
pipeline/runs/feature-<number>-<slug>/<run-id>/
```

Each run contains:

- `manifest.md` — run identity, status, current stage and resume point (created by the initializer).
- `stage-log.md` — agents invoked, observable actions, artifacts and validations per stage.
- `memory.md` — memory query, token ceiling/count, references and write outcome.
- `approvals.md` — explicit human checkpoint decisions and evidence.
- `pull-request.md` — PR, review and inline-comment links, checks, and merge verification.

Run records are local/private and excluded by the root `.gitignore`. Do not force-add them to Git or paste them into a PR. Keep evidence concise and verifiable: link to artifacts rather than duplicating large logs. Record token counts only when the memory tool reports them; otherwise use `not reported`. Do not record credentials, access tokens, hidden reasoning, or unrelated personal data.
