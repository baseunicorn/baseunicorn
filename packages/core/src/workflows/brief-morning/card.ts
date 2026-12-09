/** W01 morning brief (docs/WORKFLOWS.md): yesterday's snapshot as plain words, plus one "do this today" line. */
import { WorkflowCard } from "../../workflow";

export const card = WorkflowCard.parse({
  key: "brief.morning",
  id: "W01",
  title: "Morning brief",
  gather: ["yesterday's KpiSnapshot (W10)", "pending approvals count", "today's inventory.low_cover events"],
  compute: ["workflows/brief-morning/compose.ts briefFacts + renderBrief (deterministic template)"],
  decide: { rules: ["the 'today' line may only use numbers already in the brief, else the deterministic fallback line is used"], modelTier: "smart" },
  act: [{ tool: "sendToFounder brief_daily", risk: "draft" }],
  verify: "WhatsApp message id on the ledger (delivered/read webhook sets verifiedAt), or email sent",
  tell: { message: "brief_daily", dashboardCard: "brief" },
  value: { method: "founder_minutes_saved (weekly self-report)", basis: "none" },
  limits: { maxMessagesPerDay: 1, quietHours: true, lateByMinutes: 240 },
  defaults: { mode: "on", autonomy: "auto" },
  replaces: { agentSlug: "chief-of-staff", title: "Morning brief" },
});
