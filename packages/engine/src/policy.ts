/**
 * Approval policy and budgets (ARCHITECTURE §6.2, §6.6). Enforced in code, not in prompts.
 *   needsApproval = irreversible tool, OR ask_founder, OR a write tool whose autonomy level is `ask`,
 *                   OR a write tool committing more money than brand.approvalThresholdMinor.
 * Autonomy ladder per tool group: ask → notify → auto. External writes start on `ask`, internal writes on `auto`.
 * Money/legal groups never go below `notify`. Irreversible tools always need an approved Approval row.
 */
import type { Prisma } from "@prisma/client";
import { db } from "@baseunicorn/core/db";
import { minorExponent } from "@baseunicorn/core/money";
import type { AnyTool, Registry, ToolCtx } from "@baseunicorn/core/tools";
import { z } from "zod";

export const Level = z.enum(["ask", "notify", "auto"]);
export type Level = z.infer<typeof Level>;
type BrandPolicy = { autonomy: unknown; approvalThresholdMinor: number };

const groupOf = (t: AnyTool) => t.group ?? t.name;

export function levelFor(tool: AnyTool, autonomy: unknown): Level {
  const set = Level.safeParse((autonomy as Record<string, unknown> | null)?.[groupOf(tool)]);
  const level = set.success ? set.data : tool.external ? "ask" : "auto";
  return tool.moneyOrLegal && level === "auto" ? "notify" : level;
}

export function needsApproval(tool: AnyTool, input: unknown, brand: BrandPolicy, ctx: ToolCtx): boolean {
  if (tool.askFounder || tool.risk === "irreversible") return true;
  if (tool.risk === "read") return false;
  if (levelFor(tool, brand.autonomy) === "ask") return true;
  const amount = tool.amountMinor?.(input, ctx);
  return amount !== undefined && amount > brand.approvalThresholdMinor;
}

/** Founder changes the autonomy of a tool group. Refuses `auto` for money/legal groups. */
export async function setAutonomy(brandId: string, group: string, level: Level, reg: Registry) {
  const tools = [...reg.values()].filter((t) => groupOf(t) === group);
  if (!tools.length) throw new Error(`Unknown tool group "${group}"`);
  if (level === "auto" && tools.some((t) => t.moneyOrLegal)) throw new Error(`"${group}" moves money or has legal effect: the lowest allowed level is notify`);
  const brand = await db().brand.findUniqueOrThrow({ where: { id: brandId }, select: { autonomy: true } });
  const autonomy = { ...((brand.autonomy ?? {}) as Record<string, unknown>), [group]: level };
  await db().brand.update({ where: { id: brandId }, data: { autonomy: autonomy as Prisma.InputJsonValue } });
  return autonomy;
}

// ── budgets

/** Approximate USD → currency rates for budget checks only (override with AI_BUDGET_FX='{"INR":85}'). */
const FX: Record<string, number> = { USD: 1, INR: 85, EUR: 0.92, GBP: 0.79, AED: 3.67, SGD: 1.35, AUD: 1.52, CAD: 1.37 };
export function usdMicroToMinor(micro: number, currency: string) {
  const rates = { ...FX, ...(process.env.AI_BUDGET_FX ? JSON.parse(process.env.AI_BUDGET_FX) : {}) };
  const rate = rates[currency.toUpperCase()] ?? 1;
  return Math.ceil((micro / 1e6) * rate * 10 ** minorExponent(currency));
}

export class BudgetExceeded extends Error {}

const monthStart = (now: Date) => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));

/** Throws when this month's AI spend has reached brand.monthlyAiBudgetMinor (0 = no brand cap). */
export async function assertBudget(brand: { id: string; currency: string; monthlyAiBudgetMinor: number }, now = new Date()) {
  if (brand.monthlyAiBudgetMinor <= 0) return;
  const agg = await db().usageLedger.aggregate({ where: { brandId: brand.id, kind: "ai", at: { gte: monthStart(now) } }, _sum: { costMicroUsd: true } });
  const spentMinor = usdMicroToMinor(Number(agg._sum.costMicroUsd ?? 0), brand.currency);
  if (spentMinor >= brand.monthlyAiBudgetMinor) throw new BudgetExceeded(`Monthly AI budget reached (${spentMinor} of ${brand.monthlyAiBudgetMinor} ${brand.currency} minor units)`);
}
