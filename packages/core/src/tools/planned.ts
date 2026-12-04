/**
 * Tools that agents already name in company/ but that are not built yet. content:check accepts these names
 * (and lists who uses them) so content can be written ahead of code; the engine simply doesn't offer a tool
 * that isn't in the registry. When a tool is built, delete it here: content:check fails if a name is in both.
 * Risk levels are the intended ones (ARCHITECTURE §6.2, §6.6); the real definition decides.
 */
import type { Risk } from "./define";

export type PlannedTool = { name: string; phase: string; risk: Risk; does: string };

export const PLANNED_TOOLS: readonly PlannedTool[] = [
  // Phase 5 — cockpit
  { name: "list_approvals", phase: "5", risk: "read", does: "Pending founder approvals and questions, for the morning brief" },
  // After v1 — more connectors (payments, shipping, ads, helpdesk)
  { name: "query_shipments", phase: "after v1 (Shiprocket / ShipStation)", risk: "read", does: "Shipments with courier, AWB, NDR reason and RTO flag" },
  { name: "query_tickets", phase: "after v1 (helpdesk / email connector)", risk: "read", does: "Support tickets with the linked order" },
  { name: "query_ads", phase: "after v1 (Meta Ads / Google Ads)", risk: "read", does: "Daily spend, ROAS and purchases by campaign" },
  { name: "send_customer_message", phase: "after v1 (shipping / helpdesk connectors)", risk: "write", does: "Send a customer a message (external write: starts on ask until the founder raises autonomy)" },
  { name: "ads_update_budget", phase: "after v1 (Meta Ads / Google Ads)", risk: "write", does: "Change a campaign's daily budget (external, money: never below notify)" },
];

export const PLANNED_TOOL_NAMES = new Set(PLANNED_TOOLS.map((t) => t.name));
