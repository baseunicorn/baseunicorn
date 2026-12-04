# apps/web — rules

- Server components and server actions for anything touching data or secrets. Tokens and raw provider payloads never reach the client.
- Every page under `app/app/brand/[id]` checks workspace membership server-side before reading.
- Every number on screen shows its status chip (verified / estimated / missing / stale / conflict) and a "why" link to its inputs. Margin numbers name CM1, CM2 or CM3.
- Integration status text comes from `core/integrations.ts`; never hard-code "Connected".
- Approval cards show: action, reason, provider + account + target, exact payload, amount + currency, evidence with timestamps, "do nothing" option, expiry.
- Copy for founders, not developers: plain words, no agent jargon on first-run screens. Prefer "Draft prepared", "Awaiting your approval", "Verified in Shopify".
- Visual system: the current one in `docs/DECISIONS.md` (latest Web UI row). Don't redesign while building features.
- Poll (3 s) for live state; no websockets.
