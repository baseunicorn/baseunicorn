"use server";
/**
 * Cockpit server actions. Each checks the caller's role on the brand first (ARCHITECTURE §13):
 * members can read, comment and give tasks; owners and admins decide approvals, hire, connect and change settings.
 */
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { CostError, CostKind, detectCostConflicts, parseAmount, parseCostCsv, saveCostComponents } from "@baseunicorn/core/costs";
import { ConflictRule, PolicyDomain, PolicyError } from "@baseunicorn/core/data-policy";
import { db } from "@baseunicorn/core/db";
import { saveDataPolicy } from "@baseunicorn/core/reconcile";
import { registry } from "@baseunicorn/core/tools";
import { addMember, cancelTask, CockpitError, commentOnTask, founderTask, hireTeam, runTriggerNow, setAgentEnabled, updateBrandSettings, useDemoData } from "@baseunicorn/engine/cockpit";
import { setWritesPaused } from "@baseunicorn/engine/actions";
import { decideApproval } from "@baseunicorn/engine/loop";
import { Level, setAutonomy } from "@baseunicorn/engine/policy";
import { enqueue } from "@baseunicorn/engine/queue";
import { syncJob } from "@baseunicorn/engine/sync";
import { runWorkflowNow, saveWorkflowSetting } from "@baseunicorn/engine/workflows/settings";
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
      waApproveLimitMinor: minor(form, "waApproveLimit"),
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

/** Source-of-truth policy (Settings). Master and conflict rule per domain; validated in core/data-policy.ts. */
/** Brand-level "pause all external writes" switch. Owners and admins. */
export async function setWritesPausedAction(form: FormData) {
  const brandId = str(form, "brandId");
  await act(brandId, "/settings", async () => {
    const { userId } = await actionAccess(brandId, "admin");
    await setWritesPaused(brandId, str(form, "paused") === "1", `user:${userId}`);
  });
}

export async function saveDataPolicyAction(form: FormData) {
  const brandId = str(form, "brandId");
  await act(brandId, "/settings", async () => {
    await actionAccess(brandId, "admin");
    const change: Partial<Record<PolicyDomain, unknown>> = {};
    for (const d of PolicyDomain.options) {
      const master = str(form, `${d}.master`);
      const onConflict = ConflictRule.safeParse(str(form, `${d}.onConflict`));
      if (master || onConflict.success) change[d] = { ...(master ? { master } : {}), ...(onConflict.success ? { onConflict: onConflict.data } : {}) };
    }
    try {
      await saveDataPolicy(brandId, change);
    } catch (e) {
      if (e instanceof PolicyError) throw new CockpitError(e.message);
      throw e;
    }
    // A new unit-cost rule can settle or raise cost conflicts straight away.
    await detectCostConflicts(brandId);
  }, "Source-of-truth policy saved.");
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

/** One cost from the Costs page. Amount in major units, parsed exactly (core/costs.ts). */
export async function saveCost(form: FormData) {
  const brandId = str(form, "brandId");
  await act(brandId, "/costs", async () => {
    const { brand, userId } = await actionAccess(brandId, "admin");
    const amountMinor = parseAmount(str(form, "amount"), brand.currency);
    if (amountMinor == null) throw new CockpitError(`"${str(form, "amount")}" is not an amount in ${brand.currency}.`);
    const from = str(form, "effectiveFrom");
    await costsOrCockpitError(() =>
      saveCostComponents(brandId, [{ sku: str(form, "sku"), kind: CostKind.catch("cogs").parse(str(form, "kind")), amountMinor, currency: brand.currency, effectiveFrom: from ? new Date(`${from}T00:00:00.000Z`) : undefined, confidence: str(form, "confidence") === "estimated" ? "estimated" : "verified", note: str(form, "note") }], { source: "manual", createdBy: `user:${userId}` }),
    );
    await detectCostConflicts(brandId);
  }, "Cost saved.");
}

/** A cost sheet (CSV file or pasted text). Saves the good rows; reports the first bad lines. */
export async function importCosts(form: FormData) {
  const brandId = str(form, "brandId");
  let msg = "";
  await act(brandId, "/costs", async () => {
    const { brand, userId } = await actionAccess(brandId, "admin");
    const file = form.get("file");
    const text = file instanceof File && file.size > 0 ? (file.size > 1_000_000 ? "" : await file.text()) : str(form, "csv");
    if (!text) throw new CockpitError("Choose a CSV file (under 1 MB) or paste the rows.");
    const { rows, errors } = parseCostCsv(text, brand.currency);
    if (rows.length) {
      await costsOrCockpitError(() => saveCostComponents(brandId, rows, { source: "csv", createdBy: `user:${userId}` }));
      await detectCostConflicts(brandId);
    }
    const bad = errors.slice(0, 3).map((e) => `line ${e.line}: ${e.message}`).join(" · ");
    msg = `${rows.length} cost${rows.length === 1 ? "" : "s"} saved.${errors.length ? ` ${errors.length} skipped — ${bad}${errors.length > 3 ? " …" : ""}` : ""}`;
    if (!rows.length) throw new CockpitError(msg);
  }, undefined);
  if (msg) redirect(`${base(brandId)}/costs?msg=${encodeURIComponent(msg)}`);
}

async function costsOrCockpitError<T>(fn: () => Promise<T>) {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof CostError) throw new CockpitError(e.message);
    if (e instanceof z.ZodError) throw new CockpitError(`Check the row: ${e.issues[0]?.message ?? "invalid"}`);
    throw e;
  }
}

/** Workflows screen: on/manual/off and autonomy (owners and admins). Clamped in the engine. */
export async function saveWorkflowSettingAction(form: FormData) {
  const brandId = str(form, "brandId");
  await act(brandId, "/workflows", async () => {
    const { userId } = await actionAccess(brandId, "admin");
    const r = await saveWorkflowSetting(brandId, str(form, "key"), { mode: str(form, "mode"), autonomy: str(form, "autonomy") }, `user:${userId}`);
    if (r.clamped) throw new CockpitError(`Saved. Autonomy is ${r.autonomy}: workflows that move money or touch legal always tell you.`);
  }, "Saved");
}

/** Workflows screen: start a run now. */
export async function runWorkflowNowAction(form: FormData) {
  const brandId = str(form, "brandId");
  await act(brandId, "/workflows", async () => {
    const { userId } = await actionAccess(brandId, "admin");
    await runWorkflowNow(brandId, str(form, "key"), `user:${userId}`);
  }, "Started. It shows below in a few seconds.");
}
