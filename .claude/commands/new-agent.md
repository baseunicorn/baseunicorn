---
description: Add an agent to the company package
argument-hint: <agent-slug> <team-slug> "<title>" <reportsTo>
---
Create `company/agents/<agent-slug>/AGENTS.md` by copying the shape of an existing agent in the same team (front-matter: name, title, reportsTo, skills), add it to the team's `TEAM.md` `includes`, then run `bash scripts/verify-package.sh` and `pnpm content:sync`, and commit. Phase 2 moves agents to the `baseunicorn/v1` front-matter (ARCHITECTURE §9). Arguments: $ARGUMENTS
