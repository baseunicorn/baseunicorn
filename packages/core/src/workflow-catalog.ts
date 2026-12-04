/**
 * Run Pack v1 — the 12 workflows BaseUnicorn ships first (docs/WORKFLOWS.md).
 * Definitions only: runners are built phase by phase (docs/BUILD_PLAN_V2.md). Every entry must parse
 * against `WorkflowDefinition` (test/workflow-catalog.test.ts). `requiredCapabilities` use provider keys
 * from core/integrations.ts plus "costs" (CostComponent rows) and "messaging" (a consented customer channel).
 */
import { WorkflowDefinition } from "./workflow";

const def = (w: unknown) => WorkflowDefinition.parse(w);

export const RUN_PACK_V1 = [
  def({
    key: "brief.morning",
    version: 1,
    outcome: "Founder starts the day knowing what's true, what's leaking and what to decide",
    triggers: [{ kind: "schedule", cron: "0 8 * * *" }],
    requiredCapabilities: ["shopify"],
    freshness: { orders: 180, inventory: 180 },
    steps: [
      { key: "snapshot", actor: "deterministic", risk: "analysis" },
      { key: "write_brief", actor: "agent", risk: "draft" },
      { key: "deliver", actor: "deterministic", risk: "draft", verify: "notification delivered" },
    ],
    valueMethod: "founder_minutes_saved (weekly self-report)",
  }),
  def({
    key: "orders.cod-risk",
    version: 1,
    outcome: "Risky COD orders are confirmed, converted to prepaid or held before they ship",
    triggers: [{ kind: "event", eventType: "commerce.order_created" }],
    requiredCapabilities: ["shopify", "shiprocket"],
    freshness: { shipments: 1440 },
    steps: [
      { key: "score", actor: "deterministic", risk: "analysis" },
      { key: "draft_confirmation", actor: "agent", risk: "draft" },
      { key: "send_confirmation", actor: "provider_action", risk: "external_write", tool: "messaging.send", verify: "provider delivery receipt", fallback: "manual call task" },
      { key: "hold_or_release", actor: "provider_action", risk: "external_write", tool: "shopify.tag_order", verify: "order tags read back" },
    ],
    valueMethod: "rto_avoided × (forward + reverse freight + packaging)",
  }),
  def({
    key: "logistics.ndr-recovery",
    version: 1,
    outcome: "Failed deliveries get re-attempted or fixed before they become RTO",
    triggers: [{ kind: "event", eventType: "logistics.ndr_raised" }],
    requiredCapabilities: ["shiprocket"],
    freshness: { shipments: 120 },
    steps: [
      { key: "classify", actor: "deterministic", risk: "analysis" },
      { key: "draft_contact", actor: "agent", risk: "draft" },
      { key: "contact_customer", actor: "provider_action", risk: "external_write", tool: "messaging.send", verify: "provider delivery receipt", fallback: "manual call task" },
      { key: "request_reattempt", actor: "provider_action", risk: "external_write", tool: "shiprocket.ndr_action", verify: "next scan event shows re-attempt" },
    ],
    valueMethod: "rto_saved × (reverse freight + forward freight + COGS lock-up)",
  }),
  def({
    key: "logistics.stuck-orders",
    version: 1,
    outcome: "No paid order sits unshipped or stalled in transit without someone acting",
    triggers: [{ kind: "schedule", cron: "15 * * * *" }],
    requiredCapabilities: ["shopify", "shiprocket"],
    freshness: { orders: 120, shipments: 120 },
    steps: [
      { key: "detect", actor: "deterministic", risk: "analysis" },
      { key: "task_or_escalation", actor: "human", risk: "draft", fallback: "task for ops owner" },
    ],
    valueMethod: "orders_unstuck count",
  }),
  def({
    key: "support.wismo",
    version: 1,
    outcome: "'Where is my order?' questions are answered from live tracking without the founder",
    triggers: [{ kind: "event", eventType: "customer.ticket_created" }],
    requiredCapabilities: ["shopify", "shiprocket", "messaging"],
    freshness: { shipments: 60 },
    steps: [
      { key: "lookup", actor: "deterministic", risk: "read" },
      { key: "draft_reply", actor: "agent", risk: "draft" },
      { key: "send_reply", actor: "provider_action", risk: "external_write", tool: "messaging.send", verify: "provider delivery receipt", fallback: "copy-ready reply" },
    ],
    valueMethod: "tickets_resolved_without_founder",
  }),
  def({
    key: "logistics.weight-disputes",
    version: 1,
    outcome: "Courier weight overcharges beyond tolerance are disputed with proof",
    triggers: [{ kind: "event", eventType: "logistics.shipping_invoice_received" }],
    requiredCapabilities: ["shiprocket"],
    steps: [
      { key: "compare", actor: "deterministic", risk: "analysis" },
      { key: "dispute_pack", actor: "agent", risk: "draft" },
      { key: "raise_dispute", actor: "human", risk: "external_write", verify: "credit visible in a later invoice", fallback: "dispute pack download" },
    ],
    valueMethod: "credited_minor (verified from invoice)",
  }),
  def({
    key: "payments.settlement-reconciliation",
    version: 1,
    outcome: "Every gateway settlement line is matched to orders, or explained",
    triggers: [{ kind: "event", eventType: "payments.settlement_received" }],
    requiredCapabilities: ["razorpay", "shopify"],
    freshness: { payments: 1440 },
    steps: [
      { key: "match", actor: "deterministic", risk: "analysis" },
      { key: "exceptions", actor: "human", risk: "draft", fallback: "exception queue" },
    ],
    valueMethod: "unmatched_minor_resolved",
  }),
  def({
    key: "payments.cod-remittance",
    version: 1,
    outcome: "Every delivered COD order is remitted in full, or disputed",
    triggers: [{ kind: "event", eventType: "logistics.cod_remittance_received" }],
    requiredCapabilities: ["shiprocket", "shopify"],
    steps: [
      { key: "match", actor: "deterministic", risk: "analysis" },
      { key: "exceptions", actor: "human", risk: "draft", fallback: "exception queue" },
    ],
    valueMethod: "short_remittance_recovered_minor",
  }),
  def({
    key: "finance.daily-pnl",
    version: 1,
    outcome: "CM1/CM2/CM3 per SKU and channel every day, with the status of every input",
    triggers: [{ kind: "event", eventType: "sync.completed" }],
    requiredCapabilities: ["shopify", "costs"],
    steps: [{ key: "snapshot", actor: "deterministic", risk: "analysis" }],
  }),
  def({
    key: "inventory.replenishment",
    version: 1,
    outcome: "Fast-selling SKUs are reordered in time, with a PO the founder approved",
    triggers: [{ kind: "event", eventType: "inventory.low_cover" }],
    requiredCapabilities: ["shopify", "costs"],
    freshness: { inventory: 360, orders: 360 },
    steps: [
      { key: "calculate", actor: "deterministic", risk: "analysis" },
      { key: "proposal", actor: "agent", risk: "draft" },
      { key: "create_po", actor: "provider_action", risk: "money_or_legal", tool: "zoho.create_po_draft", verify: "PO read back from Zoho or supplier confirmation recorded", fallback: "PO PDF for email" },
    ],
    valueMethod: "stockout_days_avoided × daily_cm2",
  }),
  def({
    key: "marketing.spend-vs-margin",
    version: 1,
    outcome: "Ad money stops flowing to out-of-stock, fatigued or negative-margin products",
    triggers: [{ kind: "event", eventType: "marketing.ads_synced" }],
    requiredCapabilities: ["meta_ads", "shopify", "costs"],
    freshness: { ads: 1440, inventory: 360 },
    steps: [
      { key: "diagnose", actor: "deterministic", risk: "analysis" },
      { key: "proposal", actor: "agent", risk: "draft" },
      { key: "apply_change", actor: "human", risk: "money_or_legal", verify: "campaign state read back from Meta", fallback: "change checklist for Ads Manager" },
    ],
    valueMethod: "spend_redirected_from_negative_cm3_minor",
  }),
  def({
    key: "finance.month-end-close",
    version: 1,
    outcome: "The CA gets a reconciled month with exceptions listed, not a pile of exports",
    triggers: [{ kind: "schedule", cron: "0 9 1 * *" }],
    requiredCapabilities: ["shopify", "razorpay", "shiprocket"],
    steps: [
      { key: "reconcile", actor: "deterministic", risk: "analysis" },
      { key: "pack", actor: "agent", risk: "draft" },
      { key: "post_entries", actor: "human", risk: "money_or_legal", verify: "Zoho totals read back match the pack", fallback: "CSV pack for the CA" },
    ],
    valueMethod: "close_days and ca_hours (self-reported)",
  }),
];

export const WAVE_2 = [
  "returns.rto-restock",
  "finance.zoho-daily-drafts",
  "finance.cash-forecast",
  "inventory.ageing-expiry",
  "supply.supplier-followup",
  "pricing.discount-guardrail",
  "retention.flows",
  "customer.review-mining",
  "channels.qcom-recovery",
  "channels.stock-health",
  "compliance.calendar",
  "brief.weekly-review",
] as const;
