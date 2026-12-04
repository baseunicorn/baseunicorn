/**
 * Plan entitlements (ARCHITECTURE §1.4). Entitlements are config: change the tables, not the callers.
 * Plans only bind where billing applies (`caps().billing`); desktop and self-host get everything.
 */
import { PLAN_ORDER, planRank, type PlanName } from "./content/schema";

export { PLAN_ORDER, planRank, type PlanName };

/** The plan used when billing is off (desktop, self-host): everything on. */
export const UNLIMITED_PLAN: PlanName = "scale";
/** Length of the cloud trial and the plan it unlocks (BUILD_PLAN Phase 5). */
export const TRIAL = { days: 14, plan: "growth" as PlanName };

/**
 * Lowest plan on which a tool may run. Tools not listed are available from `starter`.
 * Build-journey tools (sourcing, label and claims work, writing to the brand graph) belong to the
 * Growth teams; the Starter plan runs the core-ops teams (CX, fulfilment, finance, data).
 */
export const TOOL_MIN_PLAN: Readonly<Record<string, PlanName>> = {
  check_label: "growth",
  check_claims: "growth",
  required_licences: "growth",
  compliance_calendar: "growth",
  search_suppliers: "growth",
  verify_gstin: "growth",
  verify_licence: "growth",
  draft_rfq: "growth",
  update_rfq: "growth",
  upsert_sku: "growth",
  upsert_supplier: "growth",
  add_claim: "growth",
  save_label_check: "growth",
};
/**
 * Connectors a workspace may have connected on each plan, Shopify included (`null` = no limit).
 * Starter = Shopify + 2 (Varun, 4 Dec 2026), so the Starter ops team's Shopify, Shiprocket and Meta Ads all fit.
 */
export const CONNECTOR_LIMIT: Readonly<Record<PlanName, number | null>> = { free: 0, starter: 3, growth: null, scale: null };

/** Brands a workspace may run on each plan (§1.4; Free = one brand for kits, no agents). */
export const BRAND_LIMIT: Readonly<Record<PlanName, number | null>> = { free: 1, starter: 1, growth: 1, scale: 5 };
/** Members (seats) per workspace. */
export const SEAT_LIMIT: Readonly<Record<PlanName, number | null>> = { free: 1, starter: 1, growth: 3, scale: 10 };

export type Entitlements = { plan: PlanName; trial: boolean; trialEndsAt: Date | null; brands: number | null; seats: number | null; connectors: number | null; agents: boolean };

/** What a workspace gets right now. Without billing (desktop, self-host) everything is unlimited. */
export function entitlements(ws: { plan: PlanName; trialEndsAt: Date | null }, opts: { billing: boolean; now?: Date }): Entitlements {
  if (!opts.billing) return { plan: UNLIMITED_PLAN, trial: false, trialEndsAt: null, brands: null, seats: null, connectors: null, agents: true };
  const plan = effectivePlan(ws, opts);
  const trial = plan !== ws.plan;
  return { plan, trial, trialEndsAt: trial ? ws.trialEndsAt : null, brands: BRAND_LIMIT[plan], seats: SEAT_LIMIT[plan], connectors: CONNECTOR_LIMIT[plan], agents: plan !== "free" };
}

export const toolMinPlan = (tool: string): PlanName => TOOL_MIN_PLAN[tool] ?? "starter";

export const planAtLeast = (have: PlanName, need: PlanName) => planRank(have) >= planRank(need);

/** The plan that decides what a workspace gets right now. */
export function effectivePlan(ws: { plan: PlanName; trialEndsAt: Date | null }, opts: { billing: boolean; now?: Date }): PlanName {
  if (!opts.billing) return UNLIMITED_PLAN;
  const now = opts.now ?? new Date();
  if (ws.trialEndsAt && ws.trialEndsAt > now && !planAtLeast(ws.plan, TRIAL.plan)) return TRIAL.plan;
  return ws.plan;
}
