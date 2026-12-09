/**
 * WhatsApp Q&A, engine side (LAUNCH_SPRINT §4.2): fast tier classifies → deterministic query (core/founder-qa.ts)
 * → templated answer with status chips and a dashboard link. Open questions ("other") get one smart-tier pass with
 * the same read-only query tools; its reply is sent only if every number in it came from a tool result, else the
 * founder gets the dashboard link. Model calls are brand-scoped and land in UsageLedger (ref "wa-qa:<message>").
 */
import { db } from "@baseunicorn/core/db";
import {
  answerQuery, CLASSIFY_SYSTEM, inventedNumbers, parseClassification, PERIOD_LABEL, QaPeriod, ruleClassify,
  type QaData, type QaLinks, type QaQuery, type StockRow,
} from "@baseunicorn/core/founder-qa";
import { addDays, dayRange, inventory, localDay, OPS_FRESH_MS, orders, payoutGaps, pnl } from "@baseunicorn/core/ops";
import { currentStatus, type DataStatus } from "@baseunicorn/core/provenance";
import { z } from "zod";
import type { InboundResult, Sender } from "./founder-inbound";
import { AnthropicModel, costMicroUsd, finalText, toolUses, type Message, type ModelClient, type ModelResponse, type Tier, type ToolSchema } from "./model";

export type QaDeps = { model?: ModelClient | null; data?: (brandId: string, now: Date) => Promise<QaData>; siteUrl?: string; maxTurns?: number };

/** [from, to) for a period, in the brand's timezone. */
export function periodRange(p: QaPeriod, now: Date, timezone: string) {
  const today = localDay(now, timezone);
  switch (p) {
    case "today": return dayRange(today, 1, timezone);
    case "yesterday": return dayRange(addDays(today, -1), 1, timezone);
    case "last_7_days": return dayRange(today, 7, timezone);
    case "last_30_days": return dayRange(today, 30, timezone);
    case "this_month": return dayRange(today, Number(today.slice(8, 10)), timezone);
  }
}

/** QaData from the normalised operating data (core/ops). W10 snapshots (S3) can replace this behind the same interface. */
export async function opsQaData(brandId: string, now: Date): Promise<QaData> {
  const brand = await db().brand.findUniqueOrThrow({ where: { id: brandId }, select: { name: true, currency: true, timezone: true } });
  const range = (p: QaPeriod) => periodRange(p, now, brand.timezone);
  /** Freshness of the data behind counts that have no MetricValue: last successful sync of any integration. */
  const syncStatus = async (keys?: string[]): Promise<DataStatus> => {
    const last = await db().integration.findFirst({ where: { brandId, lastSyncAt: { not: null }, ...(keys ? { key: { in: keys } } : {}) }, orderBy: { lastSyncAt: "desc" }, select: { lastSyncAt: true } });
    if (!last?.lastSyncAt) return "missing";
    return now.getTime() - last.lastSyncAt.getTime() > OPS_FRESH_MS ? "stale" : "verified";
  };
  return {
    brandName: brand.name,
    currency: brand.currency,
    async sales(p) {
      const r = range(p);
      const x = await pnl(brandId, r.from, r.to);
      return { orders: x.orders, revenueMinor: x.netRevenueMinor, cm2Minor: x.cm2Minor, revenueStatus: currentStatus(x.metrics.revenue, OPS_FRESH_MS, now), cm2Status: currentStatus(x.metrics.cm2, OPS_FRESH_MS, now) };
    },
    async orders(p) {
      const r = range(p);
      const where = { brandId, placedAt: { gte: r.from, lt: r.to } };
      const [total, cod, prepaid, cancelled, status] = await Promise.all([
        db().order.count({ where: { ...where, status: { not: "cancelled" } } }),
        db().order.count({ where: { ...where, status: { not: "cancelled" }, paymentMethod: "cod" } }),
        db().order.count({ where: { ...where, status: { not: "cancelled" }, paymentMethod: "prepaid" } }),
        db().order.count({ where: { ...where, status: "cancelled" } }),
        syncStatus(),
      ]);
      return { total, cod, prepaid, cancelled, status };
    },
    async order(number) {
      const bare = number.replace(/^#/, "");
      for (const n of [bare, `#${bare}`]) {
        const r = await orders(brandId, { from: new Date(0), to: new Date(now.getTime() + 86_400_000), number: n, limit: 1 });
        const o = r.orders[0];
        if (o) return { number: o.number, status: o.status, totalMinor: o.totalMinor, paymentMethod: o.paymentMethod, fulfillmentStatus: o.fulfillmentStatus, rto: o.rto };
      }
      return null;
    },
    async stock(sku) {
      const inv = await inventory(brandId, now);
      const words = (sku ?? "").toLowerCase().split(/\s+/).filter(Boolean);
      const rows: StockRow[] = inv.rows
        .filter((r) => !words.length || words.every((w) => `${r.name} ${r.sku ?? ""}`.toLowerCase().includes(w)))
        .map((r) => ({ sku: r.sku, name: r.name, available: r.available, daysOfCover: r.daysOfCover, low: r.low }));
      return { status: await syncStatus(), lowCoverDays: inv.lowCoverDays, rows };
    },
    async cash(p) {
      const r = range(p);
      const list = await payoutGaps(brandId, r.from, r.to);
      const short = list.filter((x) => x.gapMinor > 0);
      return {
        status: list.length ? (list.some((x) => x.missingOrders.length) ? "estimated" : "verified") : "missing",
        payouts: list.length,
        settledMinor: list.reduce((s, x) => s + x.paidMinor, 0),
        gapMinor: short.reduce((s, x) => s + x.gapMinor, 0),
        shortPayouts: short.length,
      };
    },
    async rto(p) {
      const r = range(p);
      const x = await pnl(brandId, r.from, r.to);
      return { status: x.rtoPct == null ? "missing" : await syncStatus(), rtoPct: x.rtoPct, rtoOrders: x.rtoOrders, orders: x.orders };
    },
    async approvals() {
      const rows = await db().approval.findMany({ where: { brandId, status: "pending" }, orderBy: { createdAt: "asc" }, select: { summary: true, amountMinor: true } });
      return { rows };
    },
  };
}

export const qaLinks = (site: string, brandId: string): QaLinks => {
  const base = `${site}/app/brand/${brandId}`;
  return { today: base, approvals: base, stock: `${base}/data`, money: `${base}/data`, orders: `${base}/data`, settings: `${base}/settings` };
};

async function recordUsage(brand: { id: string; workspaceId: string }, ref: string, tier: Tier, res: ModelResponse, at: Date) {
  await db().usageLedger.create({
    data: { workspaceId: brand.workspaceId, brandId: brand.id, kind: "ai", ref, model: res.model, units: res.usage.inputTokens + res.usage.outputTokens + res.usage.cacheReadTokens + res.usage.cacheWriteTokens, costMicroUsd: BigInt(costMicroUsd(tier, res.usage)), at },
  });
}

/** No API key (self-host without one, tests) → rules only and dashboard links for open questions. */
const defaultModel = (): ModelClient | null => (process.env.ANTHROPIC_API_KEY && !process.env.VITEST ? new AnthropicModel() : null);

/** Fast tier picks the intent; checked by `parseClassification`. No model (or an error) → the rules. */
export async function classify(text: string, brand: { id: string; workspaceId: string }, ref: string, at: Date, model: ModelClient | null): Promise<QaQuery> {
  const rule = ruleClassify(text);
  if (!model || rule.intent === "pause" || rule.intent === "help") return rule; // exact commands never need a model
  try {
    const res = await model.create({ tier: "fast", system: CLASSIFY_SYSTEM, tools: [], messages: [{ role: "user", content: text.slice(0, 500) }], maxTokens: 200 });
    await recordUsage(brand, ref, "fast", res, at);
    return parseClassification(finalText(res.content), text);
  } catch (e) {
    console.error("[engine] qa classify failed", e);
    return rule;
  }
}

const ToolInput = z.object({ period: QaPeriod.nullish(), sku: z.string().max(80).nullish(), orderNumber: z.string().max(30).nullish() });
const PERIOD_PROP = { type: "string", enum: QaPeriod.options, description: "Time window in the brand's timezone" };
const QA_TOOLS: ToolSchema[] = [
  { name: "sales", description: "Orders, net revenue and CM2 for a period, with data status.", input_schema: { type: "object", properties: { period: PERIOD_PROP }, required: ["period"] } },
  { name: "orders", description: "Order counts (COD, prepaid, cancelled) for a period, or one order by number.", input_schema: { type: "object", properties: { period: PERIOD_PROP, orderNumber: { type: "string" } } } },
  { name: "stock", description: "Units on hand and days of cover; product words filter, none = all.", input_schema: { type: "object", properties: { sku: { type: "string" } } } },
  { name: "cash", description: "Payouts settled and how much came in short for a period.", input_schema: { type: "object", properties: { period: PERIOD_PROP }, required: ["period"] } },
  { name: "rto", description: "RTO % and RTO orders for a period.", input_schema: { type: "object", properties: { period: PERIOD_PROP }, required: ["period"] } },
  { name: "approvals", description: "Approvals waiting for the founder.", input_schema: { type: "object", properties: {} } },
];

async function runQaTool(name: string, input: unknown, data: QaData): Promise<unknown> {
  const i = ToolInput.parse(input ?? {});
  const p = i.period ?? "today";
  switch (name) {
    case "sales": return data.sales(p);
    case "orders": return i.orderNumber ? data.order(i.orderNumber) : data.orders(p);
    case "stock": return data.stock(i.sku);
    case "cash": return data.cash(p);
    case "rto": return data.rto(p);
    case "approvals": return data.approvals();
    default: throw new Error(`Unknown tool ${name}`);
  }
}

const OPEN_SYSTEM = (brandName: string, currency: string) => `You answer a consumer-brand founder's WhatsApp question about ${brandName}.
Use the tools to read numbers; they are read-only. Money values ending in "Minor" are in minor units of ${currency} (divide by 100).
Rules: quote only numbers that appear in tool results, and name each figure's status (verified/estimated/stale/missing/conflict).
Never calculate new totals, ratios or forecasts. Never promise to take an action. No customer names or contact details.
If the tools can't answer, say so in one line. Reply in at most 4 short lines of plain text.`;

/** Smart tier with read-only query tools, for questions outside the fixed intents. null = not answerable safely. */
export async function openAnswer(text: string, data: QaData, brand: { id: string; workspaceId: string }, ref: string, at: Date, model: ModelClient, maxTurns = 4): Promise<string | null> {
  const messages: Message[] = [{ role: "user", content: text.slice(0, 1000) }];
  const sources: unknown[] = [Object.values(PERIOD_LABEL)];
  for (let turn = 0; turn < maxTurns; turn++) {
    const res = await model.create({ tier: "smart", system: OPEN_SYSTEM(data.brandName, data.currency), tools: QA_TOOLS, messages, maxTokens: 1024 });
    await recordUsage(brand, ref, "smart", res, at);
    const uses = toolUses(res.content);
    if (!uses.length) {
      const reply = finalText(res.content);
      if (!reply) return null;
      const invented = inventedNumbers(reply, sources, data.currency, text);
      if (invented.length) {
        console.warn("[engine] qa fallback quoted numbers not in tool results; not sent", invented);
        return null;
      }
      return reply;
    }
    messages.push({ role: "assistant", content: res.content });
    const results = [];
    for (const u of uses) {
      try {
        const out = await runQaTool(u.name, u.input, data);
        sources.push(out);
        results.push({ type: "tool_result" as const, tool_use_id: u.id, content: JSON.stringify(out) });
      } catch (e) {
        results.push({ type: "tool_result" as const, tool_use_id: u.id, content: `Error: ${e instanceof Error ? e.message : String(e)}`, is_error: true });
      }
    }
    messages.push({ role: "user", content: results });
  }
  return null;
}

/** Answers one free-text message. `pause` is handled by the caller before this (founder-inbound.ts). */
export async function answerQuestion(s: Sender, text: string, at: Date, ref: string, deps: QaDeps = {}): Promise<InboundResult> {
  const brandRow = s.brands[0];
  if (!brandRow) return { outcome: "qa:no_brand", reply: "You don't have a brand set up yet. Open BaseUnicorn to add one." };
  const brand = { id: brandRow.id, workspaceId: s.workspaceId };
  const site = (deps.siteUrl ?? process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
  const links = qaLinks(site, brand.id);
  const model = deps.model === undefined ? defaultModel() : deps.model;
  const q = await classify(text, brand, ref, at, model);
  const data = await (deps.data ?? opsQaData)(brand.id, at);
  const many = s.brands.length > 1 ? `\n(Answers are for ${brandRow.name}. Open the app for your other brands.)` : "";
  if (q.intent !== "other" && q.intent !== "pause") {
    const a = await answerQuery(q, data, links);
    return { outcome: `qa:${q.intent}`, reply: a.text + many, brandId: brand.id };
  }
  const open = model ? await openAnswer(text, data, brand, ref, at, model, deps.maxTurns).catch((e) => (console.error("[engine] qa fallback failed", e), null)) : null;
  if (open) return { outcome: "qa:open", reply: `${open}\nOpen in dashboard: ${links.today}${many}`, brandId: brand.id };
  return { outcome: "qa:link", reply: `I can't answer that one here yet. Open in dashboard: ${links.today}\nSend HELP for what I can answer.`, brandId: brand.id };
}
