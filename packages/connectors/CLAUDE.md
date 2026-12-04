# packages/connectors — rules

A connector is a **translator**, nothing more. It owns: auth and token refresh, an API client (pagination, rate limits, retry), provider payload schemas (Zod), normalisation into core models, full + incremental sync, webhook verification and parsing, explicit actions, error translation.
It never owns: business rules, cross-provider matching, approval policy, prompts, margin formulas. Those live in `core` / `engine`.

## Checklist for a new connector (one folder: `src/<provider>/`)
- [ ] A workflow in `docs/BUILD_PLAN_V2.md` needs it (no workflow → no connector)
- [ ] Entry in `core/src/integrations.ts` registry with honest `status` and `docsCheckedAt`
- [ ] Pin the API version; minimal scopes; scopes shown in the UI
- [ ] Tokens encrypted with `src/crypto.ts`; never logged, never returned to the browser or model
- [ ] Upserts keyed `(brandId, source, externalId)`; keep `raw`, `sourceUpdatedAt`, `syncedAt`
- [ ] Per-resource sync checkpoints with a safe overlap window
- [ ] Webhooks: provider-specific verification on **raw bytes** (Shopify/Razorpay HMAC; Shiprocket token header), then the inbox. Re-fetch the entity before acting on it
- [ ] Actions: go through the action ledger with an idempotency key; read back after write
- [ ] Error classes: transient | auth | permission | validation | conflict | unknown_outcome | terminal (SPEC §12.6, lines `1276,1286p`)
- [ ] Fixtures in `test/fixtures/<provider>/`, scrubbed of secrets and PII; normaliser tests against them
- [ ] Manual / report-import fallback defined

Provider specifics: SPEC §8 (`582,891p`) and §31 (`3091,3195p`). Check the official docs link in §43 before coding; record the date checked.
