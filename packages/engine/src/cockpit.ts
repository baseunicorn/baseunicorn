/**
 * What the founder does from the cockpit (apps/web calls these after checking the caller's role):
 * create a brand, fill it with demo data, hire the team (+ the Brand CEO's kickoff task), give an agent a task,
 * run a routine now, switch agents on/off, change settings. Plus the approvals digest the scheduler sends.
 */
import type { Prisma } from "@prisma/client";
import { countryByCode } from "@baseunicorn/core/catalog";
import type { ContentSource } from "@baseunicorn/core/content";
import { db } from "@baseunicorn/core/db";
import { formatMinor, formatMoney } from "@baseunicorn/core/money";
import { isOptedIn } from "@baseunicorn/core/founder-message";
import { loadFounderChannel } from "@baseunicorn/core/founder-channel";
import { notify as coreNotify, type Notice } from "@baseunicorn/core/notify";
import { entitlements } from "@baseunicorn/core/plans";
import { caps, type Capabilities } from "@baseunicorn/core/runtime";
import { seedDemo } from "./demo";
import { sendToFounder, type FounderSendOpts } from "./whatsapp";
import { hire } from "./hire";
import { enqueue as queueEnqueue, type EnqueueInput } from "./queue";
import { render } from "./condition";

type Enqueue = (j: EnqueueInput) => Promise<unknown>;
type Opts = { enqueue?: Enqueue; now?: Date; caps?: Pick<Capabilities, "billing">; content?: ContentSource };

export class CockpitError extends Error {}

export async function createBrand(workspaceId: string, b: { name: string; country: string; category: string; timezone?: string }, opts: Opts = {}) {
  const ws = await db().workspace.findUniqueOrThrow({ where: { id: workspaceId }, include: { _count: { select: { brands: true } } } });
  const ent = entitlements(ws, { billing: (opts.caps ?? caps()).billing, now: opts.now });
  if (ent.brands != null && ws._count.brands >= ent.brands) throw new CockpitError(`Your ${ent.plan} plan runs ${ent.brands} brand${ent.brands === 1 ? "" : "s"}. Upgrade to add another.`);
  const country = countryByCode(b.country);
  return db().brand.create({ data: { workspaceId, name: b.name.trim().slice(0, 80), country: b.country, category: b.category, currency: country.currency, timezone: b.timezone ?? (b.country === "IN" ? "Asia/Kolkata" : "UTC") } });
}

/** 90 days of demo operating data in this brand (replaces earlier demo rows). */
export async function useDemoData(brandId: string, opts: Opts = {}) {
  return seedDemo({ brandId, now: opts.now, enqueue: opts.enqueue, hireAgents: false });
}

export const KICKOFF_TITLE = "Kickoff: take charge of the brand";

/** Hires agents and triggers for the plan, activates the brand and gives the Brand CEO a kickoff task (once). */
export async function hireTeam(brandId: string, by: string, opts: Opts = {}) {
  const result = await hire(brandId, { content: opts.content, caps: opts.caps, now: opts.now });
  await db().brand.update({ where: { id: brandId }, data: { status: "active" } });
  const ceo = await db().agent.findUnique({ where: { brandId_slug: { brandId, slug: "brand-ceo" } } });
  let kickoff = null;
  if (ceo?.enabled) {
    const created = await db().task.createMany({
      data: [{ brandId, agentId: ceo.id, title: KICKOFF_TITLE, body: "Read the brand profile and the last 30 days (get_kpis, and ask the leads for anything you need). Write a one-page state of the brand: what is working, the 3 biggest risks with numbers, and this week's 3 priorities with an owner each. Assign the priorities to your leads with create_task.", origin: "system", createdBy: by, dedupeKey: `kickoff:${brandId}` }],
      skipDuplicates: true,
    });
    kickoff = await db().task.findUnique({ where: { dedupeKey: `kickoff:${brandId}` } });
    if (created.count && kickoff) await (opts.enqueue ?? queueEnqueue)({ kind: "run_task", payload: { taskId: kickoff.id }, dedupeKey: `run_task:${kickoff.id}` });
  }
  // Events from the last day (e.g. raised by the first sync, before anyone was hired) now reach the new team.
  // Safe to repeat: a task is created at most once per event × trigger.
  const since = new Date((opts.now ?? new Date()).getTime() - 86_400_000);
  const recent = await db().event.findMany({ where: { brandId, occurredAt: { gte: since } }, select: { id: true } });
  for (const e of recent) await (opts.enqueue ?? queueEnqueue)({ kind: "process_event", payload: { eventId: e.id }, dedupeKey: `process_event:${e.id}` });
  return { ...result, kickoffTaskId: kickoff?.id ?? null, replayedEvents: recent.length };
}

/** The founder gives an agent a task. */
export async function founderTask(brandId: string, agentSlug: string, t: { title: string; body?: string }, by: string, opts: Opts = {}) {
  const agent = await db().agent.findUnique({ where: { brandId_slug: { brandId, slug: agentSlug } } });
  if (!agent?.enabled) throw new CockpitError("That agent isn't on the team (or is switched off)");
  const task = await db().task.create({ data: { brandId, agentId: agent.id, title: t.title.slice(0, 200), body: t.body ?? "", origin: "founder", createdBy: by } });
  await (opts.enqueue ?? queueEnqueue)({ kind: "run_task", payload: { taskId: task.id }, dedupeKey: `run_task:${task.id}` });
  return task;
}

/** Runs a routine (cron or event trigger) now, once per minute at most. */
export async function runTriggerNow(brandId: string, triggerId: string, by: string, opts: Opts = {}) {
  const t = await db().trigger.findFirst({ where: { id: triggerId, brandId } });
  if (!t) throw new CockpitError("Routine not found");
  const agent = await db().agent.findUnique({ where: { brandId_slug: { brandId, slug: t.agentSlug } } });
  if (!agent?.enabled) throw new CockpitError("That agent is switched off");
  const now = opts.now ?? new Date();
  const dedupeKey = `trigger:${t.id}:manual:${now.toISOString().slice(0, 16)}`;
  const created = await db().task.createMany({ data: [{ brandId, agentId: agent.id, title: render(t.title, {}).slice(0, 200), body: render(t.body, {}), origin: "trigger", createdBy: by, dedupeKey }], skipDuplicates: true });
  const task = await db().task.findUniqueOrThrow({ where: { dedupeKey } });
  if (created.count) await (opts.enqueue ?? queueEnqueue)({ kind: "run_task", payload: { taskId: task.id }, dedupeKey: `run_task:${task.id}` });
  return task;
}

export async function setAgentEnabled(brandId: string, slug: string, enabled: boolean) {
  const r = await db().agent.updateMany({ where: { brandId, slug }, data: { enabled } });
  if (!r.count) throw new CockpitError("Agent not found");
}

export async function cancelTask(brandId: string, taskId: string, by: string) {
  const r = await db().task.updateMany({ where: { id: taskId, brandId, status: { in: ["todo", "blocked", "waiting_approval"] } }, data: { status: "cancelled" } });
  if (r.count) {
    await db().taskComment.create({ data: { taskId, author: "founder", body: `Cancelled by ${by}` } });
    await db().approval.updateMany({ where: { taskId, status: "pending" }, data: { status: "expired" } });
  }
  return r.count > 0;
}

export async function commentOnTask(brandId: string, taskId: string, body: string, opts: Opts = {}) {
  const task = await db().task.findFirst({ where: { id: taskId, brandId } });
  if (!task) throw new CockpitError("Task not found");
  await db().taskComment.create({ data: { taskId, author: "founder", body: body.slice(0, 4000) } });
  // A comment on a finished or blocked task re-opens it for the agent.
  if (["done", "blocked", "failed"].includes(task.status) && task.agentId) {
    await db().task.update({ where: { id: taskId }, data: { status: "todo" } });
    await (opts.enqueue ?? queueEnqueue)({ kind: "run_task", payload: { taskId }, dedupeKey: `run_task:${taskId}` });
  }
}

export async function updateBrandSettings(brandId: string, s: { name?: string; timezone?: string; approvalThresholdMinor?: number; monthlyAiBudgetMinor?: number; ops?: Record<string, unknown>; waApproveLimitMinor?: number }) {
  const brand = await db().brand.findUniqueOrThrow({ where: { id: brandId } });
  if (s.timezone) {
    try {
      new Intl.DateTimeFormat("en", { timeZone: s.timezone });
    } catch {
      throw new CockpitError(`Unknown timezone "${s.timezone}"`);
    }
  }
  const prev = (brand.profile ?? {}) as Record<string, unknown>;
  const profile =
    s.ops || s.waApproveLimitMinor != null
      ? {
          ...prev,
          ...(s.ops ? { ops: { ...((prev.ops ?? {}) as object), ...s.ops } } : {}),
          // Above this per action, WhatsApp's Approve only links to the web confirm (core/approval-token.ts).
          ...(s.waApproveLimitMinor != null ? { whatsapp: { ...((prev.whatsapp ?? {}) as object), approveLimitMinor: Math.max(0, Math.round(s.waApproveLimitMinor)) } } : {}),
        }
      : undefined;
  const data: Prisma.BrandUpdateInput = {
    ...(s.name ? { name: s.name.slice(0, 80) } : {}),
    ...(s.timezone ? { timezone: s.timezone } : {}),
    ...(s.approvalThresholdMinor != null ? { approvalThresholdMinor: Math.max(0, Math.round(s.approvalThresholdMinor)) } : {}),
    ...(s.monthlyAiBudgetMinor != null ? { monthlyAiBudgetMinor: Math.max(0, Math.round(s.monthlyAiBudgetMinor)) } : {}),
    ...(profile ? { profile: profile as Prisma.InputJsonValue } : {}),
  };
  await db().brand.update({ where: { id: brandId }, data });
  // A new timezone moves every cron slot: let the scheduler recompute them.
  if (s.timezone && s.timezone !== brand.timezone) await db().trigger.updateMany({ where: { brandId, kind: "cron" }, data: { nextRunAt: null } });
}

/** Adds a member by email (seat limit applies). */
export async function addMember(workspaceId: string, email: string, role: "admin" | "member", opts: Opts = {}) {
  const ws = await db().workspace.findUniqueOrThrow({ where: { id: workspaceId }, include: { _count: { select: { memberships: true } } } });
  const ent = entitlements(ws, { billing: (opts.caps ?? caps()).billing, now: opts.now });
  if (ent.seats != null && ws._count.memberships >= ent.seats) throw new CockpitError(`Your ${ent.plan} plan has ${ent.seats} seat${ent.seats === 1 ? "" : "s"}.`);
  const user = await db().user.upsert({ where: { email: email.toLowerCase() }, create: { email: email.toLowerCase() }, update: {} });
  await db().membership.upsert({ where: { workspaceId_userId: { workspaceId, userId: user.id } }, create: { workspaceId, userId: user.id, role }, update: { role } });
  return user;
}

// ── approvals digest

/** Approvals wait this long before a digest goes out, so a burst becomes one message. */
export const DIGEST_SETTLE_MS = 2 * 60_000;

/**
 * One notice per brand listing approvals and questions that haven't been notified yet (owners and admins).
 * Runs on every scheduler tick; each approval goes out once.
 */
export async function sendDigests(opts: { now?: Date; notify?: (n: Notice) => Promise<void>; siteUrl?: string; whatsapp?: FounderSendOpts } = {}) {
  const now = opts.now ?? new Date();
  const send = opts.notify ?? coreNotify;
  const due = await db().approval.findMany({
    where: { status: "pending", notifiedAt: null, createdAt: { lte: new Date(now.getTime() - DIGEST_SETTLE_MS) } },
    include: { brand: { select: { id: true, name: true, currency: true, workspaceId: true } }, task: { select: { title: true, agent: { select: { slug: true } } } } },
    orderBy: { createdAt: "asc" },
  });
  const byBrand = new Map<string, typeof due>();
  for (const a of due) byBrand.set(a.brandId, [...(byBrand.get(a.brandId) ?? []), a]);
  const site = (opts.siteUrl ?? process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
  let sent = 0;
  for (const [brandId, list] of byBrand) {
    const brand = list[0].brand;
    // Claim first so two schedulers can't both send the same approvals.
    const claimed = await db().approval.updateMany({ where: { id: { in: list.map((a) => a.id) }, notifiedAt: null }, data: { notifiedAt: now } });
    if (!claimed.count) continue;
    const people = await db().membership.findMany({ where: { workspaceId: brand.workspaceId, role: { in: ["owner", "admin"] } }, include: { user: { select: { email: true } } } });
    const lines = list.map((a) => `• ${a.tool === "ask_founder" ? "Question" : "Approve"}: ${a.summary}${a.amountMinor != null ? ` (${formatMinor(a.amountMinor, brand.currency)})` : ""} — ${a.task.agent?.slug ?? "agent"}`);
    const title = `${brand.name}: ${list.length} ${list.length === 1 ? "decision" : "decisions"} waiting for you`;
    const body = `${lines.join("\n")}\n\nNothing irreversible happens until you decide.`;
    for (const p of people.length ? people : [{ user: { email: undefined as string | undefined } }])
      try {
        await send({ to: p.user.email ?? undefined, title, body, url: `${site}/app/brand/${brandId}` });
        sent++;
      } catch (e) {
        console.error("[engine] digest failed", e);
      }
    // WhatsApp: one bu_approval per decision to each owner/admin who opted in, with Approve/Reject signed for their
    // phone. Questions (ask_founder) need a typed answer, so they stay in the app. The email digest above is the
    // record and the fallback, so a WhatsApp send that can't go (cap, quiet hours, failure) sends no second email.
    for (const p of people) {
      if (!isOptedIn((await loadFounderChannel(brand.workspaceId, p.userId))?.state)) continue;
      for (const a of list.filter((x) => x.tool !== "ask_founder"))
        try {
          await sendToFounder(
            { kind: "approval", brandId, brandName: brand.name, approvalId: a.id, action: `${a.summary}${a.amountMinor != null ? ` (${formatMoney(a.amountMinor, brand.currency)})` : ""}`, reason: a.task.title, url: `${site}/app/brand/${brandId}/approvals/${a.id}` },
            { workspaceId: brand.workspaceId, memberId: p.userId, idempotencyKey: `wa-approval:${a.id}:${p.userId}` },
            { ...opts.whatsapp, now, email: async () => {} },
          );
        } catch (e) {
          console.error("[engine] whatsapp approval failed", e);
        }
    }
  }
  return { brands: byBrand.size, approvals: due.length, sent };
}
