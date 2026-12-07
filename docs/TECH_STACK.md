# Tech stack and scale plan

Rule: **boring, few pieces, one of each.** The stack below already runs in `main`; v2 adds four small libraries and no new services. Scale changes happen only when a trigger in §3 fires, never in advance.

## 1. The stack (decided)
| Layer | Choice | Why |
|---|---|---|
| Language | TypeScript everywhere, Node 22, pnpm workspaces | One language for web, engine, connectors, content tooling |
| Web + API | Next.js 15 App Router, React, Tailwind v4 (`apps/web`) | Server components keep secrets server-side; one deploy unit |
| Auth | Auth.js (next-auth) + Prisma adapter | Already in place; email sign-in |
| Database | **One Postgres** (Neon in cloud, local Postgres for dev and self-host) | Relational truth for money, mappings and audit trails |
| ORM | Prisma 6, **`prisma db push` only** | Owner's convention; additive schema changes |
| Validation and types | Zod 4; TS types inferred from Zod | One definition per shared type |
| Agent engine | Our own loop in `packages/engine` (Anthropic SDK; Sonnet smart tier, Haiku fast tier, IDs from env) | Decided; no agent framework |
| Queue and scheduler | Postgres `Job` table, `FOR UPDATE SKIP LOCKED`, cron via `croner` | No Redis; jobs commit in the same transaction as the data that caused them |
| Workers | Hosted: queue drain inside Vercel functions (`/api/engine/run`, up to 200 s; long runs resume from their saved transcript). Self-host: `pnpm engine` (long-running) | Free hosting with no machine to babysit (DECISIONS 2026-12-04); the queue is safe across both |
| Files | `core/storage.ts`: local disk or S3-compatible (Cloudflare R2) | Report uploads, exported assets, evidence |
| Email | Resend (`core/notify.ts`) | Approvals digest, morning brief |
| Product analytics | PostHog | Funnel and workflow events |
| Tests | Vitest; recorded provider fixtures; `ScriptedModel` for agent loops | Deterministic CI with no network |
| MCP | `packages/mcp` exports core tools (stdio + HTTP) | Claude Code and other agents can use BaseUnicorn |

### v2 additions (all small, permissive licences)
| Need | Library | Licence | Phase |
|---|---|---|---|
| CSV parsing for report import | `papaparse` | MIT | V2-2 |
| XLSX parsing | `exceljs` | MIT | V2-2 |
| Error tracking | `@sentry/nextjs` + `@sentry/node` | MIT | V2-1 |
| Browser end-to-end tests | `@playwright/test` | Apache-2.0 | V2-9 |

Add each to `THIRD_PARTY_NOTICES.md` when installed. No PDF parsing for finance data until a known template justifies it.

### Not adding (and why)
Redis/BullMQ (Postgres queue is enough), Kafka, Temporal/Inngest (our `WorkflowRun` state machine on the Job table covers durable steps), microservices, a vector database (use `pgvector` in the same Postgres if semantic search is ever needed), GraphQL server, a second ORM, any agent framework.

## 2. Patterns that keep it from breaking
1. **Contracts first.** Every new domain starts as a Zod contract in `packages/core/src/*.ts` with a unit test. Code and UI come after.
2. **Connectors are pure translators.** Auth, client, normalise, sync, webhooks, actions. No business rules, no prompts (SPEC §11.3).
3. **Webhook inbox.** Verify → insert `WebhookReceipt` + enqueue `Job` in one transaction → ack. Processing happens in the worker.
4. **Idempotency everywhere.** Upserts on `(brandId, source, externalId)`; actions keyed by `actionIdempotencyKey` before the HTTP call.
5. **Snapshots, not live aggregation.** Metrics are computed per brand per day into snapshot rows (with formula version), then read. The Today screen never scans raw orders.
6. **Capabilities, not modes.** Cloud/desktop/self-host differences live in `core/runtime.ts`; plan differences in `core/plans.ts`.
7. **Fixture-recorded tests per connector.** Scrubbed real payloads in `test/fixtures/<provider>/`. A connector without fixtures doesn't merge.
8. **One PR per phase step**, CI green on each commit: typecheck → lint → test → content:check → build → compose smoke.

## 3. Scale triggers (do nothing until one fires)
| Signal | Threshold | Then |
|---|---|---|
| Job queue lag | p95 > 60 s, or > 200 jobs/s sustained | 1) nightly move of finished jobs to `JobArchive`; 2) partial index on `status='queued'`; 3) more worker replicas. Still Postgres |
| Operating-data size | `Order`/`OrderLine` > 50M rows | Monthly range partitions on `createdAt`; analytics reads go to a Neon read replica |
| Metric computation | Snapshot job > 30 s for one brand | Incremental recompute (only days touched since last run) |
| Webhook ingest | > 100 requests/s | Thin receiver (edge function) that only verifies and writes the inbox row |
| Cloud tenants | Before 100 paying brands share one DB | Postgres row-level security on brand-owned tables (`set_config('app.brand_id', …)` per transaction) |
| Model spend | AI cost > 15% of a plan's price for the median brand | Move steps to the fast tier, cache tool results, cut prompt size; budgets per brand are already enforced |
| One provider's rate limits | Repeated 429s | Per-connection token bucket in `connectors/shared/retry.ts`; widen sync intervals |
| Web latency | p95 page > 1.5 s | Cache snapshot reads; move heavy pages to server components with streaming |
