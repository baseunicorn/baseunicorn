/**
 * Honest public status for a workflow, derived from core/integrations.ts (DECISIONS, Marketing site v2).
 * Never typed by hand: when a connector ships, its workflows move forward on their own.
 */
import { REGISTRY, STATUS_LABEL, canShowConnected, type CapabilityStatus } from "@baseunicorn/core/integrations";
import type { WorkflowDefinition } from "@baseunicorn/core/workflow";

/** Internal capability names in the catalogue that resolve to a provider. */
const ALIAS: Record<string, string> = { messaging: "whatsapp_cloud" };

export const PROVIDER_NAME: Record<string, string> = {
  shopify: "Shopify",
  shiprocket: "Shiprocket",
  razorpay: "Razorpay",
  zoho_books: "Zoho Books",
  meta_ads: "Meta Ads",
  google_ads: "Google Ads",
  whatsapp_cloud: "WhatsApp",
  amazon: "Amazon",
  blinkit: "Blinkit",
  zepto: "Zepto",
  instamart: "Instamart",
  canva: "Canva",
  costs: "Your product costs",
};

const RANK: CapabilityStatus[] = ["live", "beta", "partner_required", "report_import", "manual_handoff", "coming_soon"];

/** The best status any capability of a provider has; undefined when the provider isn't in the registry. */
export function providerStatus(provider: string): CapabilityStatus | undefined {
  const caps = REGISTRY.filter((r) => r.provider === (ALIAS[provider] ?? provider));
  if (!caps.length) return undefined;
  return caps.map((c) => c.status).sort((a, b) => RANK.indexOf(a) - RANK.indexOf(b))[0];
}

export type Need = { key: string; name: string; ready: boolean; label: string };
export type Availability = { status: "early" | "building"; needs: Need[] };

export function workflowAvailability(w: Pick<WorkflowDefinition, "requiredCapabilities">): Availability {
  const needs = w.requiredCapabilities.map((key): Need => {
    const s = providerStatus(key);
    const name = PROVIDER_NAME[ALIAS[key] ?? key] ?? key;
    // `costs` (cost entry) isn't a provider and isn't built yet (V2-1), so it counts as not ready.
    if (!s) return { key, name, ready: false, label: "Coming soon" };
    return { key, name, ready: canShowConnected(s), label: STATUS_LABEL[s] };
  });
  return { status: needs.every((n) => n.ready) ? "early" : "building", needs };
}

type Step = WorkflowDefinition["steps"][number];
export type TraceKind = "checks" | "drafts" | "approve" | "acts" | "you";
export type TraceRow = { kind: TraceKind; text: string; where?: string; verified?: string };

const TOOL_PROVIDER: Record<string, string> = { messaging: "WhatsApp", shopify: "Shopify", shiprocket: "Shiprocket", zoho: "Zoho Books", razorpay: "Razorpay", meta: "Meta Ads" };
const NEEDS_APPROVAL = new Set(["external_write", "money_or_legal", "destructive"]);

/**
 * Plain-language trace of a workflow from its catalogue steps. A "You approve" row is inserted before any
 * automated consequential write, matching the approval rule enforced in code (CLAUDE rule 10).
 */
export function traceOf(steps: Step[], labels: Record<string, string>): TraceRow[] {
  const rows: TraceRow[] = [];
  for (const s of steps) {
    const text = labels[s.key] ?? s.key;
    const verified = s.verify;
    if (s.actor === "provider_action") {
      if (NEEDS_APPROVAL.has(s.risk)) rows.push({ kind: "approve", text: "You approve" });
      rows.push({ kind: "acts", text, where: s.tool ? TOOL_PROVIDER[s.tool.split(".")[0]] : undefined, verified });
    } else if (s.actor === "human") rows.push({ kind: "you", text, verified });
    else if (s.actor === "agent") rows.push({ kind: "drafts", text, verified });
    else rows.push({ kind: "checks", text, verified });
  }
  return rows;
}
