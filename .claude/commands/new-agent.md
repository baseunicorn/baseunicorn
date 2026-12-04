---
description: Add an agent to the company package
argument-hint: <agent-slug> <team-slug> "<title>" <manager>
---
Create `company/agents/<agent-slug>/AGENTS.md` by copying the shape of an existing agent in the same team (`baseunicorn/v1` front-matter, ARCHITECTURE §9: name, slug, title, manager, tier, plan, skills, tools, connectors, triggers), add it to the team's `TEAM.md` `members`, then run `pnpm content:check` and `pnpm content:build`, and commit. Arguments: $ARGUMENTS
