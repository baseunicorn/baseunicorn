# packages/core — rules

Domain logic and data. No HTTP handlers, no React. The only Prisma schema lives in `prisma/schema.prisma` (`db push` only).

## v2 contracts (read the file you need, they're short)
| File | Holds |
|---|---|
| `src/provenance.ts` | Data status (verified/estimated/missing/stale/conflict), metric input kinds, completeness label |
| `src/data-policy.ts` | Per-brand source-of-truth policy and deterministic conflict resolution |
| `src/channels.ts` | Channel types, commercial models, which revenue measure each produces |
| `src/integrations.ts` | Integration modes, honest status labels, provider capability registry |
| `src/lifecycle.ts` | Lifecycle stages, stage states, progress computed from milestones |
| `src/workflow-catalog.ts` | Run Pack v1: the 12 workflow definitions (docs/WORKFLOWS.md) |
| `src/workflow.ts` | Workflow definition contract, run states and allowed transitions, spec risk class → existing `Risk` mapping |

## Rules
- New shared type = Zod schema here first, with a test, before any UI or connector code.
- Metrics return value + status + inputs + `formulaVersion`; never a bare number when an input is estimated or missing.
- Money: integer minor units + currency (`money.ts`). Never floats for money or kg/litre quantities.
- Schema changes are additive. Before adding a model, check `grep -n '^model ' prisma/schema.prisma`; extend instead of duplicating.
- Every brand-owned model has `brandId` + index + `onDelete: Cascade` from Brand; external rows have `@@unique([brandId, source, externalId])`.
