# Skill template (copy into company/skills/<slug>/SKILL.md)

```markdown
---
name: <slug>
description: <One sentence: when an agent should use this skill. Start with a verb.>
status: ready            # stub | draft | ready
packs: [global]          # or [in-food-supplements, ...] if it depends on a pack
source: original         # or "adapted from coreyhaines31/marketingskills (MIT)"
approval: <none | required before X>
---

# <Title>

## When to use
- Trigger conditions (events, tasks, schedules)

## Inputs
- What you need, where to get it (brand-graph fields, MCP tools, the founder)

## Steps
1. Concrete, ordered steps. Include tool calls by name (e.g. `supplier-graph.search_suppliers`).
2. ...

## Decision rules
- If X then Y, with real thresholds (e.g. "RTO risk score ≥ 0.6 → force prepaid or partial COD").

## Output
- Exact artefact (table/JSON/doc) and where it is saved (brand-graph key, task comment).

## Approval
- What needs board approval and the exact approval-request text.

## Quality checklist
- [ ] Every external fact has a source
- [ ] Numbers add up (show the working)
- [ ] Nothing irreversible done without approval

## References
- Links (official sources first), with an as-of date
```

Rules:
- Write it like an experienced operator wrote it: specific numbers, real failure modes, no fluff.
- Keep it under about 250 lines. Put long tables in `references/`.
- India-specific skills are prefixed `in-`. Pack-dependent rules belong in the pack, not hard-coded in the skill.
