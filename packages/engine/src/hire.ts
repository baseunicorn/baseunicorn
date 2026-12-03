/**
 * Hire: turn content (company/agents) into a brand's Agent and Trigger rows, filtered by plan.
 *
 * - Plan: the workspace's effective plan (trial included) where billing applies; everything otherwise
 *   (desktop, self-host). Read through capabilities, never the mode.
 * - An agent is hired when the plan is at or above its `plan`. If its manager isn't hired on this plan,
 *   it reports to the nearest hired manager up the chain (on Starter the Inventory Planner reports to the CEO).
 * - Idempotent: re-hiring updates agents in place and upserts content triggers by key. The founder's
 *   on/off switches on agents and triggers are kept; founder-made triggers (key null) are never touched.
 * - Agents that fall out of the plan (downgrade) or out of content are switched off, and their content
 *   triggers removed, so nothing fires for them.
 */
import { Prisma } from "@prisma/client";
import { content as defaultContent, type ContentSource } from "@baseunicorn/core/content";
import { triggerKey } from "@baseunicorn/core/content/compile";
import { db } from "@baseunicorn/core/db";
import { effectivePlan, planAtLeast, type PlanName } from "@baseunicorn/core/plans";
import { caps as defaultCaps, type Capabilities } from "@baseunicorn/core/runtime";

export type HireResult = { plan: PlanName; hired: string[]; created: string[]; switchedOff: string[]; triggers: number };

export async function hire(brandId: string, opts: { content?: ContentSource; caps?: Pick<Capabilities, "billing">; now?: Date } = {}): Promise<HireResult> {
  const content = opts.content ?? defaultContent();
  const brand = await db().brand.findUniqueOrThrow({ where: { id: brandId }, include: { workspace: { select: { plan: true, trialEndsAt: true } } } });
  const plan = effectivePlan(brand.workspace, { billing: (opts.caps ?? defaultCaps()).billing, now: opts.now });

  const all = content.agents();
  const bySlug = new Map(all.map((a) => [a.slug, a]));
  const hiredSet = new Set(all.filter((a) => planAtLeast(plan, a.plan)).map((a) => a.slug));
  const managerOf = (slug: string) => {
    let m = bySlug.get(slug)?.manager ?? null;
    for (let i = 0; m && !hiredSet.has(m) && i < all.length; i++) m = bySlug.get(m)?.manager ?? null;
    return m && hiredSet.has(m) ? m : null;
  };
  const hired = all.filter((a) => hiredSet.has(a.slug));

  return db().$transaction(async (tx) => {
    const existing = await tx.agent.findMany({ where: { brandId }, select: { slug: true } });
    const had = new Set(existing.map((a) => a.slug));
    const created: string[] = [];
    for (const a of hired) {
      const data = { name: a.name, title: a.title, managerSlug: managerOf(a.slug), tier: a.tier, skills: a.skills, tools: a.tools, contentVersion: a.contentVersion };
      await tx.agent.upsert({ where: { brandId_slug: { brandId, slug: a.slug } }, create: { brandId, slug: a.slug, ...data }, update: data });
      if (!had.has(a.slug)) created.push(a.slug);
    }
    const off = existing.map((a) => a.slug).filter((s) => !hiredSet.has(s));
    if (off.length) await tx.agent.updateMany({ where: { brandId, slug: { in: off } }, data: { enabled: false } });

    // Content triggers: upsert by key; remove content triggers that are no longer wanted.
    const wanted = hired.flatMap((a) => a.triggers.map((t) => ({ agentSlug: a.slug, key: triggerKey(a.slug, t), t })));
    const current = new Map((await tx.trigger.findMany({ where: { brandId, key: { not: null } } })).map((t) => [t.key!, t]));
    for (const { agentSlug, key, t } of wanted) {
      const data = {
        agentSlug,
        kind: t.cron ? ("cron" as const) : ("event" as const),
        cron: t.cron ?? null,
        eventType: t.on ?? null,
        condition: t.when ? ({ expr: t.when } as Prisma.InputJsonValue) : Prisma.DbNull,
        title: t.title,
        body: t.body,
      };
      const prev = current.get(key);
      if (prev) await tx.trigger.update({ where: { id: prev.id }, data });
      else await tx.trigger.create({ data: { brandId, key, ...data } });
    }
    const keep = new Set(wanted.map((w) => w.key));
    const stale = [...current.keys()].filter((k) => !keep.has(k));
    if (stale.length) await tx.trigger.deleteMany({ where: { brandId, key: { in: stale } } });

    return { plan, hired: hired.map((a) => a.slug), created, switchedOff: off, triggers: wanted.length };
  });
}
