---
description: Scaffold a country × category pack with cited rules
argument-hint: <iso2>-<category> e.g. us-supplements
---
Create `company/packs/$1/` following docs/PACKS_SPEC.md: PACK.md plus rules/*.yaml.
- Research the primary regulations (government sites first) and draft at least 10 rules. Each rule needs `source` and `as_of`, with `status: unverified` until a human verifies it.
- Add references/ summaries in your own words (CC BY-SA). Never paste regulation text wholesale.
- Run `pnpm content:check`, then `pnpm content:build`.
