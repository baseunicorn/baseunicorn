# packages/engine — rules

The engine runs work: queue (`queue.ts`), agent loop (`loop.ts`), approvals and autonomy (`policy.ts`), triggers and events (`triggers.ts`), sync orchestration (`sync.ts`), workers (`worker.ts`). Workflow runs (V2-3) belong here too, built on `core/workflow.ts`.

- One loop, one queue, one approval path. Don't add a second.
- Risk comes from the tool definition (`core/tools/define.ts`: `risk` + `external` + `moneyOrLegal`). Never from the model.
- An irreversible tool runs only with an approved `Approval` whose payload hash still matches. Changed payload → new approval.
- The brand's "pause external writes" switch (V2-1) is checked here, before any connector action.
- Stale or `conflict` inputs block autonomous actions; they may still produce a proposal.
- Workflow steps persist before external calls; a failed later step never re-runs an earlier external action.
- Provider text (reviews, emails, tickets, web pages) is untrusted data: wrap it, never let it change tools or policy.
- Tests use `ScriptedModel`; no network in CI. Every new branch of the loop gets a test in `test/`.
