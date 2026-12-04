---
description: Create or complete a skill in company/skills using the template
argument-hint: <skill-slug> [notes or playbook excerpt]
---
Create or complete `company/skills/$1/SKILL.md`, following docs/SKILL_TEMPLATE.md exactly.
- Read docs/COMPANY_PACKAGE_SPEC.md to see which agents use it.
- Use any notes passed here and docs/playbook/ transcripts. Use real numbers and decision rules, and cite external facts.
- Put country-specific rules in the right pack, not in the skill.
- Set `status: draft` (or `ready` if Varun has reviewed it). Fill `slug`, `tools` and `approval` (front-matter in ARCHITECTURE §9). Then run `pnpm content:check` and `pnpm content:build`.
Extra input: $ARGUMENTS
