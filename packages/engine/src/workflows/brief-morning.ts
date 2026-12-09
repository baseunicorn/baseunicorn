/**
 * W01 morning brief. snapshot → write_brief → deliver (catalogue steps). Numbers come only from yesterday's W10
 * snapshot; the smart tier writes one "today" line, which is dropped for a deterministic one if it brings a new number.
 */
import { db } from "@baseunicorn/core/db";
import { addDays, localDay, OPS_FRESH_MS, snapshotDay } from "@baseunicorn/core/ops";
import { currentStatus, type DataStatus, type MetricValue } from "@baseunicorn/core/provenance";
import { acceptTodayLine, briefFacts, BriefFacts, fallbackToday, renderBrief, todayPrompt } from "@baseunicorn/core/workflows/brief-morning/compose";
import { costMicroUsd, finalText } from "../model";
import { sendToFounder } from "../whatsapp";
import { WorkflowWait, type WorkflowSteps } from "./runner";

type Delivered = Record<string, { via: string; reason?: string; providerMessageId?: string }>;

export const briefMorning: WorkflowSteps = {
  async snapshot(ctx) {
    const brandId = ctx.run.brandId;
    const brand = await db().brand.findUniqueOrThrow({ where: { id: brandId }, select: { timezone: true, currency: true } });
    const at = typeof ctx.run.trigger.slot === "string" ? new Date(ctx.run.trigger.slot) : ctx.now;
    const day = addDays(localDay(at, brand.timezone), -1);
    let snap = await db().kpiSnapshot.findUnique({ where: { brandId_period: { brandId, period: day } } });
    // W10 normally wrote it after the last sync; if not (no sync since midnight), compute it now from what we have.
    if (!snap && (await db().integration.count({ where: { brandId, status: "connected" } }))) {
      await snapshotDay(brandId, day);
      snap = await db().kpiSnapshot.findUnique({ where: { brandId_period: { brandId, period: day } } });
    }
    const data = (snap?.data ?? null) as (Record<string, unknown> & { metrics?: Record<string, MetricValue> }) | null;
    const st = (k: string): DataStatus => {
      const m = data?.metrics?.[k];
      return m ? currentStatus(m, OPS_FRESH_MS, ctx.now) : "missing";
    };
    const since = new Date(ctx.now.getTime() - 24 * 3600_000);
    const low = await db().event.findMany({ where: { brandId, type: "inventory.low_cover", occurredAt: { gte: since } }, orderBy: { occurredAt: "desc" }, take: 20 });
    const seen = new Set<string>();
    const lowStock = low
      .map((e) => e.payload as { name?: string; sku?: string; variant?: string; days_cover?: number | null })
      .map((p) => ({ name: String(p.sku || p.name || p.variant || "a SKU"), daysCover: typeof p.days_cover === "number" ? p.days_cover : null }))
      .filter((s) => !seen.has(s.name) && seen.add(s.name))
      .sort((a, b) => (a.daysCover ?? 1e9) - (b.daysCover ?? 1e9));
    const pendingApprovals = await db().approval.count({ where: { brandId, status: "pending" } });
    return briefFacts(day, brand.currency, data as never, { status: { orders: st("orders"), revenue: st("revenue"), cm2: st("cm2"), ad_spend: st("ad_spend") }, lowStock, pendingApprovals });
  },

  async write_brief(ctx) {
    const facts = BriefFacts.parse(ctx.outputs.snapshot);
    let proposed: string | null = null;
    let usedModel: string | null = null;
    if (ctx.deps.model && facts.hasSnapshot) {
      const brand = await db().brand.findUniqueOrThrow({ where: { id: ctx.run.brandId }, select: { workspaceId: true } });
      const p = todayPrompt(facts);
      try {
        const res = await ctx.deps.model.create({ tier: "smart", system: p.system, tools: [], messages: [{ role: "user", content: p.user }], maxTokens: 200 });
        proposed = finalText(res.content);
        usedModel = res.model;
        const u = res.usage;
        await db().usageLedger.create({ data: { workspaceId: brand.workspaceId, brandId: ctx.run.brandId, kind: "ai", ref: ctx.run.id, model: res.model, units: u.inputTokens + u.outputTokens + u.cacheReadTokens + u.cacheWriteTokens, costMicroUsd: BigInt(costMicroUsd("smart", u)), at: ctx.now } });
      } catch (e) {
        console.error("[workflow] brief.morning today line failed; using the fallback", e instanceof Error ? e.message : e);
      }
    }
    const accepted = acceptTodayLine(proposed, facts);
    const today = accepted ?? fallbackToday(facts);
    return { ...renderBrief(facts, today), today, todaySource: accepted ? "model" : "fallback", model: usedModel, rejected: accepted ? null : proposed };
  },

  async deliver(ctx) {
    const brief = ctx.outputs.write_brief as { summary: string; date: string };
    const brand = await db().brand.findUniqueOrThrow({ where: { id: ctx.run.brandId }, select: { id: true, name: true, workspaceId: true } });
    const owners = await db().membership.findMany({ where: { workspaceId: brand.workspaceId, role: "owner" }, select: { userId: true } });
    const done: Delivered = { ...((ctx.partial as Delivered | undefined) ?? {}) };
    const site = (ctx.deps.siteUrl ?? process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
    let wait = null as Date | null;
    for (const o of owners) {
      if (done[o.userId]) continue;
      const r = await sendToFounder(
        { kind: "brief_daily", brandId: brand.id, brandName: brand.name, date: brief.date, summary: brief.summary, url: `${site}/app/brand/${brand.id}` },
        { workspaceId: brand.workspaceId, memberId: o.userId, idempotencyKey: `wf:${ctx.run.id}:brief:${o.userId}` },
        { email: ctx.deps.email, fetch: ctx.deps.fetch, now: ctx.now },
      );
      if (r.via === "none" && r.delivery?.action === "defer") {
        wait = !wait || r.delivery.until < wait ? r.delivery.until : wait;
        continue;
      }
      done[o.userId] = { via: r.via, ...("reason" in r ? { reason: r.reason } : {}), ...("providerMessageId" in r ? { providerMessageId: r.providerMessageId } : {}) };
      await ctx.checkpoint(done);
    }
    if (wait) throw new WorkflowWait(wait, "founder's quiet hours");
    const sent = Object.values(done).filter((d) => d.via === "whatsapp" || d.via === "email").length;
    if (sent) await ctx.recordOutcome({ kind: "brief_delivered", valueMinor: null, currency: null, status: Object.values(done).some((d) => d.via === "whatsapp") ? "verified" : "estimated", method: "WhatsApp message id or email sent", evidence: { recipients: sent } });
    return { recipients: owners.length, delivered: done };
  },
};
