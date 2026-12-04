"use server";
/**
 * Cockpit server actions. Each checks the caller's role on the brand first (ARCHITECTURE §13):
 * members can read, comment and give tasks; owners and admins decide approvals, hire, connect and change settings.
 */
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@baseunicorn/core/db";
import { registry } from "@baseunicorn/core/tools";
import { addMember, cancelTask, CockpitError, commentOnTask, founderTask, hireTeam, runTriggerNow, setAgentEnabled, updateBrandSettings, useDemoData } from "@baseunicorn/engine/cockpit";
import { decideApproval } from "@baseunicorn/engine/loop";
import { Level, setAutonomy } from "@baseunicorn/engine/policy";
import { enqueue } from "@baseunicorn/engine/queue";
import { syncJob } from "@baseunicorn/engine/sync";
import { actionAccess, webContent } from "@/lib/cockpit";
import { kickEngine } from "@/lib/engine-kick";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const base = (brandId: string) => `/app/brand/${brandId}`;

/** Runs `fn`; a CockpitError goes back to the page as ?msg=…, anything else is thrown. */
async function act(brandId: string, path: string, fn: () => Promise<unknown>, ok?: string) {
  // Whatever the action queued (a task, a resumed run, a sync) starts right after this response.
  kickEngine();
  let msg = ok;
  try {
    await fn();
  } catch (e) {
    if (!(e instanceof CockpitError) && !(e instanceof Error && /Only the brand|access|Sign in|lowest allowed|Unknown/.test(e.message))) throw e;
    msg = e.message;
  }
  revalidatePath(base(brandId), "layout");
  if (msg) redirect(`${base(brandId)}${path}?msg=${encodeURIComponent(msg)}`);
}

export async function decide(form: FormData) {
  const brandId = str(form, "brandId");
  const decision = str(form, "decision") === "approved" ? "approved" : "rejected";
  const note = str(form, "note") || undefined;
  await act(brandId, str(form, "back"), async () => {
    const { userId } = await actionAccess(brandId, "admin");
    const user = await db().user.findUniqueOrThrow({ where: { id: userId }, select: { email: true } });
    const r = await decideApproval(str(form, "approvalId"), { decision, by: user.email, note, brandId });
    if (!r) throw new CockpitError("Already decided");
  });
}

export async function demoData(form: FormData) {
  const brandId = str(form, "brandId");
  await act(brandId, "/connections", async () => {
    await actionAccess(brandId, "admin");
    await useDemoData(brandId);
  }, "Demo data loaded: 90 days of orders, stock, payouts, ads and tickets.");
}

export async function hireAction(form: FormData) {
  const brandId = str(form, "brandId");
  await act(brandId, "", async () => {
    const { userId } = await actionAccess(brandId, "admin");
    const r = await hireTeam(brandId, `founder:${userId}`, { content: webContent() });
    if (!r.hired.length) throw new CockpitError("Your plan doesn't include agent teams. Upgrade to Starter or start the trial.");
  });
}

export async function newTask(form: FormData) {
  const brandId = str(form, "brandId");
  const p = z.object({ agent: z.string().min(1), title: z.string().min(3).max(200), body: z.string().max(4000) }).safeParse({ agent: str(form, "agent"), title: str(form, "title"), body: str(form, "body") });
  await act(brandId, "/tasks", async () => {
    const { userId } = await actionAccess(brandId, "member");
    if (!p.success) throw new CockpitError("Pick an agent and give the task a title (3+ characters).");
    const t = await founderTask(brandId, p.data.agent, { title: p.data.title, body: p.data.body }, `founder:${userId}`);
    redirect(`${base(brandId)}/tasks/${t.id}`);
  });
}

export async function comment(form: FormData) {
  const brandId = str(form, "brandId");
  const taskId = str(form, "taskId");
  await act(brandId, `/tasks/${taskId}`, async () => {
    await actionAccess(brandId, "member");
    const body = str(form, "body");
    if (body) await commentOnTask(brandId, taskId, body);
  });
}

export async function cancel(form: FormData) {
  const brandId = str(form, "brandId");
  const taskId = str(form, "taskId");
  await act(brandId, `/tasks/${taskId}`, async () => {
    const { userId } = await actionAccess(brandId, "admin");
    await cancelTask(brandId, taskId, `founder:${userId}`);
  });
}

export async function runNow(form: FormData) {
  const brandId = str(form, "brandId");
  await act(brandId, "/team", async () => {
    const { userId } = await actionAccess(brandId, "admin");
    const t = await runTriggerNow(brandId, str(form, "triggerId"), `founder:${userId}`);
    redirect(`${base(brandId)}/tasks/${t.id}`);
  });
}

export async function toggleAgent(form: FormData) {
  const brandId = str(form, "brandId");
  await act(brandId, "/team", async () => {
    await actionAccess(brandId, "admin");
    await setAgentEnabled(brandId, str(form, "slug"), str(form, "enabled") === "true");
  });
}

export async function autonomy(form: FormData) {
  const brandId = str(form, "brandId");
  await act(brandId, "/team", async () => {
    await actionAccess(brandId, "admin");
    const level = Level.safeParse(str(form, "level"));
    if (!level.success) throw new CockpitError("Pick ask, notify or auto");
    await setAutonomy(brandId, str(form, "group"), level.data, registry);
  });
}

export async function syncNow(form: FormData) {
  const brandId = str(form, "brandId");
  await act(brandId, "/connections", async () => {
    await actionAccess(brandId, "admin");
    const i = await db().integration.findFirst({ where: { id: str(form, "integrationId"), brandId } });
    if (!i) throw new CockpitError("Connection not found");
    await enqueue(syncJob(i.id, "incremental"));
  }, "Sync queued. It runs on the engine within a minute.");
}

const minor = (f: FormData, k: string) => {
  const v = str(f, k);
  if (!v) return undefined;
  const n = Number(v.replace(/,/g, ""));
  if (!Number.isFinite(n) || n < 0) throw new CockpitError(`${k} must be a positive number`);
  return Math.round(n * 100);
};

export async function saveSettings(form: FormData) {
  const brandId = str(form, "brandId");
  await act(brandId, "/settings", async () => {
    await actionAccess(brandId, "admin");
    const bps = str(form, "paymentFeePct");
    const cover = str(form, "lowCoverDays");
    await updateBrandSettings(brandId, {
      name: str(form, "name") || undefined,
      timezone: str(form, "timezone") || undefined,
      approvalThresholdMinor: minor(form, "approvalThreshold"),
      monthlyAiBudgetMinor: minor(form, "monthlyAiBudget"),
      ops: {
        ...(minor(form, "shippingPerOrder") != null ? { shippingPerOrderMinor: minor(form, "shippingPerOrder") } : {}),
        ...(minor(form, "rtoReturnShipping") != null ? { rtoReturnShippingMinor: minor(form, "rtoReturnShipping") } : {}),
        ...(minor(form, "packagingPerOrder") != null ? { packagingPerOrderMinor: minor(form, "packagingPerOrder") } : {}),
        ...(minor(form, "codFee") != null ? { codFeeMinor: minor(form, "codFee") } : {}),
        ...(bps ? { paymentFeeBps: Math.round(Number(bps) * 100) } : {}),
        ...(cover ? { lowCoverDays: Number(cover) } : {}),
      },
    });
  }, "Saved.");
}

export async function invite(form: FormData) {
  const brandId = str(form, "brandId");
  await act(brandId, "/settings", async () => {
    const { workspace } = await actionAccess(brandId, "admin");
    const email = z.string().email().safeParse(str(form, "email"));
    if (!email.success) throw new CockpitError("Enter a valid email");
    await addMember(workspace.id, email.data, str(form, "role") === "admin" ? "admin" : "member");
  }, "Member added. They sign in with that email.");
}
