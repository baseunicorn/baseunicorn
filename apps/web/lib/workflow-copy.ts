/**
 * Public copy for the Run Pack v1 workflows (DECISIONS, Marketing site v2). Keyed by the catalogue keys in
 * core/workflow-catalog.ts; test/workflow-copy.test.ts fails if a key or step label is missing either way.
 * Words a founder uses: no agent names, no framework vocabulary.
 */
import { RUN_PACK_V1 } from "@baseunicorn/core/workflow-catalog";
import type { WorkflowDefinition } from "@baseunicorn/core/workflow";

export type GroupId = "orders" | "money" | "profit" | "rhythm";
export const GROUPS: { id: GroupId; title: string }[] = [
  { id: "orders", title: "Orders and delivery" },
  { id: "money", title: "Money in" },
  { id: "profit", title: "Profit and stock" },
  { id: "rhythm", title: "Every day, every month" },
];

export type WorkflowCopy = {
  slug: string;
  title: string;
  line: string;
  when: string;
  group: GroupId;
  steps: Record<string, string>;
};

export const WORKFLOW_COPY: Record<string, WorkflowCopy> = {
  "orders.cod-risk": {
    slug: "cod-risk", title: "COD risk check", group: "orders", when: "When a COD order comes in",
    line: "Risky COD orders are confirmed, moved to prepaid or held before they ship.",
    steps: { score: "Scores the order's risk", draft_confirmation: "Drafts a confirmation message", send_confirmation: "Sends it to the customer", hold_or_release: "Holds or releases the order in Shopify" },
  },
  "logistics.ndr-recovery": {
    slug: "failed-deliveries", title: "Failed delivery rescue", group: "orders", when: "When a delivery fails",
    line: "Re-attempt or fix the address before the parcel comes back.",
    steps: { classify: "Reads the courier's reason", draft_contact: "Drafts a message to the customer", contact_customer: "Messages the customer", request_reattempt: "Requests a re-attempt in Shiprocket" },
  },
  "logistics.stuck-orders": {
    slug: "stuck-orders", title: "Stuck orders", group: "orders", when: "Every hour",
    line: "No paid order sits unshipped or stalled without someone acting.",
    steps: { detect: "Finds unshipped or stalled orders", task_or_escalation: "Raises a task or a courier escalation" },
  },
  "support.wismo": {
    slug: "where-is-my-order", title: "Where's my order?", group: "orders", when: "When a customer asks",
    line: "Replies drafted from live tracking, so you don't have to look it up.",
    steps: { lookup: "Looks up live tracking", draft_reply: "Drafts the reply", send_reply: "Sends the reply" },
  },
  "logistics.weight-disputes": {
    slug: "courier-overcharges", title: "Courier overcharges", group: "money", when: "When the courier bills you",
    line: "Parcels billed above their packed weight are disputed, with proof.",
    steps: { compare: "Compares billed and packed weight", dispute_pack: "Builds the dispute with proof", raise_dispute: "You file it with the courier" },
  },
  "payments.settlement-reconciliation": {
    slug: "gateway-payouts", title: "Gateway payouts", group: "money", when: "When Razorpay pays out",
    line: "Every payout line matched to its orders, or explained.",
    steps: { match: "Matches payouts to orders and refunds", exceptions: "Flags what doesn't match" },
  },
  "payments.cod-remittance": {
    slug: "cod-remittance", title: "COD remittance", group: "money", when: "When the courier pays out COD",
    line: "Every delivered COD order paid in full, or disputed.",
    steps: { match: "Matches the payout to delivered orders", exceptions: "Flags short or late payments" },
  },
  "finance.daily-pnl": {
    slug: "true-profit", title: "True daily profit", group: "profit", when: "After every sync",
    line: "Profit per SKU and channel after every cost, with what's estimated marked.",
    steps: { snapshot: "Works out CM1, CM2 and CM3 per SKU and channel" },
  },
  "inventory.replenishment": {
    slug: "reorder", title: "Reorder on time", group: "profit", when: "When stock runs low",
    line: "A purchase order ready before you run out.",
    steps: { calculate: "Works out how much to order", proposal: "Drafts the order", create_po: "Creates the PO in Zoho Books" },
  },
  "marketing.spend-vs-margin": {
    slug: "ad-spend", title: "Ad spend vs margin", group: "profit", when: "Every day, after ads sync",
    line: "Stop paying to advertise products that are out of stock or losing money.",
    steps: { diagnose: "Finds spend on out-of-stock or loss-making SKUs", proposal: "Proposes what to pause or cut", apply_change: "You change it in Ads Manager" },
  },
  "brief.morning": {
    slug: "morning-brief", title: "Morning brief", group: "rhythm", when: "Every morning at 8",
    line: "Yesterday's numbers, what's leaking, and what needs you.",
    steps: { snapshot: "Pulls yesterday's numbers", write_brief: "Writes your brief", deliver: "Sends it to you" },
  },
  "finance.month-end-close": {
    slug: "month-end", title: "Month-end pack", group: "rhythm", when: "On the 1st of every month",
    line: "A reconciled month for your CA, with the exceptions listed.",
    steps: { reconcile: "Reconciles sales, fees, COD and payouts", pack: "Builds the pack for your CA", post_entries: "You post the entries in Zoho Books" },
  },
};

export type PublicWorkflow = WorkflowCopy & { key: string; def: WorkflowDefinition };

/** Run Pack v1 in display order (group order, then copy order). */
export const WORKFLOWS: PublicWorkflow[] = GROUPS.flatMap((g) =>
  Object.entries(WORKFLOW_COPY)
    .filter(([, c]) => c.group === g.id)
    .map(([key, c]) => {
      const def = RUN_PACK_V1.find((w) => w.key === key);
      if (!def) throw new Error(`workflow copy for unknown key ${key}`);
      return { ...c, key, def };
    }),
);

/** Wave 2 titles (docs/WORKFLOWS.md), keyed by core WAVE_2 keys. Shown as a list, labelled Wave 2. */
export const WAVE_2_TITLES: Record<string, string> = {
  "returns.rto-restock": "Returns back on the shelf",
  "finance.zoho-daily-drafts": "Daily drafts in Zoho Books",
  "finance.cash-forecast": "13-week cash forecast",
  "inventory.ageing-expiry": "Ageing and expiring stock",
  "supply.supplier-followup": "Supplier follow-up",
  "pricing.discount-guardrail": "Discount guardrail",
  "retention.flows": "Repeat-purchase reminders",
  "customer.review-mining": "What reviews are telling you",
  "channels.qcom-recovery": "Quick-commerce and marketplace recovery",
  "channels.stock-health": "Stock across channels",
  "compliance.calendar": "Compliance calendar",
  "brief.weekly-review": "Weekly business review",
};
