# SPEC_v2 — section index (read this, not the whole spec)

`SPEC_v2.md` is 4,000 lines (~45k tokens). **Never read it whole.** Find the section below and read only its lines:

```bash
sed -n '2803,3015p' docs/spec/SPEC_v2.md   # e.g. §29 Quick commerce
```

SPEC_v2 is the **product target**. Where it disagrees with `IDEA.md`, `docs/BUILD_PLAN_V2.md` or `docs/DECISIONS.md`, those win (see "Resolved conflicts" below).

## Topic → section
| I'm working on… | Read |
|---|---|
| Why we exist, boundary, what we never build | IDEA.md (not the spec) |
| Lifecycle stages, gates | §4, §32.3 |
| Today / Journey / Work / Connections screens | §5, §32 |
| Source of truth, conflicts, provenance | §6.2–6.3, §10.3, §15.2 |
| Any connector (auth, webhooks, sync) | §8.<provider>, §11, §12 |
| Webhook inbox, idempotency, error classes | §12 |
| Workflow definition, approvals, verify-after-write | §36 (§13 is the older draft) |
| Inventory replenishment | §14.1 |
| Order → delivery, NDR/RTO | §14.2, §35.2 |
| Payment + settlement reconciliation | §14.3, §15 |
| Month-end close | §14.4, §35.6 |
| Canva / creative | §8.6, §31.3, §14.5 |
| Ads (Meta/Google) | §8.7–8.8, §14.6 |
| Channel archetypes (D2C vs marketplace vs q-com vs retail) | §28 |
| Quick commerce (Blinkit/Zepto/Instamart) | §29 |
| Marketplaces, ONDC, retail/distributor | §30 |
| Report import centre (CSV/XLSX) | §37 |
| Capability registry, honest status labels | §38, §19 |
| New schema models | §10.4, §34 |
| Security rules | §16, §41 |
| Provider doc links | §24, §43 |

## Section → lines
| Section | Lines |
|---|---|
| Header + §0 instructions for IDE agent | `1,47p` |
| 1. Product definition | `48,110p` |
| 2. Product principles | `111,130p` |
| 3. Customer segments and entry paths | `131,205p` |
| 4. The consumer business lifecycle | `206,376p` |
| 5. Information architecture and customer experience | `377,491p` |
| 6. Integration philosophy: connect the stack | `492,558p` |
| 7. Provider integration matrix and priority | `559,581p` |
| 8. Provider-specific requirements (8.1 Shopify … 8.10 others) | `582,891p` |
| 9. Integration UX | `892,982p` |
| 10. Canonical data model and system of record | `983,1073p` |
| 11. Connector architecture | `1074,1194p` |
| 12. Event, sync and reliability architecture | `1195,1286p` |
| 13. Workflow and action system (older draft of §36) | `1287,1387p` |
| 14. High-value end-to-end workflows (A–G) | `1388,1588p` |
| 15. Financial and operational intelligence | `1589,1643p` |
| 16. Security, privacy, governance | `1644,1663p` |
| 17. Observability, quality, analytics | `1664,1731p` |
| 18. Release and SLOs | `1732,1749p` |
| 19. UX copy and status language | `1750,1768p` |
| 20. Roadmap Phases 0–10 — **superseded by BUILD_PLAN_V2** | `1769,1991p` |
| 21. First-release checklist | `1992,2050p` |
| 22. Product decisions to make | `2051,2069p` |
| 23. IDE build prompts — **superseded by BUILD_PLAN_V2** | `2070,2172p` |
| 24. Provider documentation links | `2173,2243p` |
| 25. Definition of done | `2244,2264p` |
| 26. Product boundary: the control plane | `2269,2338p` |
| 27. Touchpoint map (27.1–27.19) | `2339,2744p` |
| 28. Sales channel operating models | `2745,2802p` |
| 29. Quick commerce | `2803,3015p` |
| 30. Ecommerce, marketplaces, other channels | `3016,3090p` |
| 31. Provider ecosystem and integration strategy | `3091,3195p` |
| 32. Web app information architecture | `3196,3350p` |
| 33. Progressive onboarding | `3351,3407p` |
| 34. Canonical data + event extensions | `3408,3503p` |
| 35. Cross-provider workflows | `3504,3595p` |
| 36. Workflow/action design contract | `3596,3651p` |
| 37. Report imports | `3652,3688p` |
| 38. Integrations UX + capability registry | `3689,3738p` |
| 39. Roadmap Phases A–L — **superseded by BUILD_PLAN_V2** | `3739,3867p` |
| 40. Outcome metrics by lifecycle | `3868,3889p` |
| 41. Non-negotiable product rules | `3890,3907p` |
| 42. IDE master prompt — **superseded by BUILD_PLAN_V2** | `3908,3953p` |
| 43. Research references (checked 4 Dec 2026) | `3954,4013p` |
| 44. Final definition | `4014,4021p` |

## Resolved conflicts inside the spec
The spec contradicts itself in places. These are settled; code follows the right-hand column.

| Spec says | Also says | We use |
|---|---|---|
| §13.3: 7 risk classes | §36.3: 5 risk classes | Neither as a new enum. Keep the existing `Risk` (`read`/`write`/`irreversible`) + flags `external`, `moneyOrLegal` in `core/tools/define.ts`; `core/workflow.ts` maps spec classes onto it |
| §13.2 state list | §36.2 state list | `core/workflow.ts` `WorkflowState` (union of both, deduped) |
| §26.4: 4 modes | §31.1: 6 modes, §38.3: 5 | `core/capabilities.ts` `IntegrationMode` = api, mcp, partner, file, report_import, manual |
| §19 status labels | §42 rule 14 adds "Partner required", "Report import" | `core/capabilities.ts` `CapabilityStatus` |
| §20 Phases 0–10 | §39 Phases A–L | `docs/BUILD_PLAN_V2.md` |
| §5.1 eight-item nav | §32.1 five-group nav | §32.1, collapsed by lifecycle stage (pre-launch founders don't see Operate) |
| "Every department is an AI agent team" (ARCHITECTURE §1) | "Workflows are the product; agents are machinery" (§13.1) | Workflows. Agents stay as the execution layer and are not the first-run experience |
