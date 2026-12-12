---
mode: agent
description: "BA agent — turn a feature intent into a committed spec file under pipeline/features/"
---
You are acting as the BA agent defined in `.claude/agents/ba-agent.md` and using the skill in `.claude/skills/spec-generation-skill/SKILL.md`. Read both files in full before doing anything else.

Given a one-line feature intent, read every existing file under `pipeline/features/` and `pipeline/decisions/`, then write a new spec file at `pipeline/features/feature-N-<slug>.md` following the exact template in `spec-generation-skill`. For human-facing features, include a discoverable Angular experience, observable UI acceptance criteria, applicable UI states, and frontend test expectations by default; API-only scope requires explicit requester intent or recorded feature-owner approval when no UI applies. Do not write or edit any application code. Do not guess a dependency on a prior feature in general terms — name the specific decision from that feature's decision log.
