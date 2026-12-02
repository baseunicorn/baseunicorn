import { countryByCode } from "./catalog";
import { db } from "./db";
import type { LaunchPlan } from "./kit/engine";
import type { NameOption } from "./kit/names";
import * as paperclip from "./paperclip";
import type { StoredKit } from "./store";

export async function createBrandFromKit(kit: StoredKit, userId: string, chosenName?: string) {
  const existing = await db().brand.findUnique({ where: { kitId: kit.id } });
  if (existing) return existing;
  const names = (kit.sections.find((s) => s.key === "names")?.data as { options?: NameOption[] } | undefined)?.options ?? [];
  const name = (chosenName || (kit.input.path === "brand" ? kit.input.brandName || kit.input.productName : names[0]?.name) || kit.title).slice(0, 80);
  const launch = kit.sections.find((s) => s.key === "launch")?.data as LaunchPlan | undefined;
  const country = countryByCode(kit.input.country);
  return db().brand.create({
    data: {
      userId, kitId: kit.id, name, country: kit.input.country, category: kit.input.category, currency: country.currency,
      approvals: {
        create: (launch?.weeks ?? []).flatMap((w) =>
          w.tasks.filter((t) => t.approval).map((t, i) => ({
            paperclipRef: `kit:w${w.week}:${i}`,
            title: t.task,
            team: t.team,
            detail: { week: w.week, theme: w.theme, source: "brand kit launch plan" },
          })),
        ),
      },
    },
  });
}

export async function hireCompany(brandId: string) {
  const brand = await db().brand.findUniqueOrThrow({ where: { id: brandId } });
  if (brand.paperclipCompanyId) return brand;
  await db().brand.update({ where: { id: brandId }, data: { status: "hiring" } });
  try {
    const { companyId } = await paperclip.importCompany(brand.name);
    await paperclip.createKickoffTask(
      companyId,
      "Execute the 30-day launch plan in the brand kit",
      `Brand: ${brand.name} (${brand.country}, ${brand.category}, ${brand.currency}). Read the brand kit, turn the 30-day launch plan into tasks for each department lead, and route every irreversible step to the board for approval.`,
    );
    return db().brand.update({ where: { id: brandId }, data: { status: "hired", paperclipCompanyId: companyId, paperclipLog: null } });
  } catch (err) {
    return db().brand.update({ where: { id: brandId }, data: { status: "failed", paperclipLog: err instanceof Error ? err.message.slice(0, 2000) : String(err) } });
  }
}

/** Pull pending approvals from Paperclip into the inbox mirror. */
export async function syncApprovals(brandId: string) {
  const brand = await db().brand.findUniqueOrThrow({ where: { id: brandId } });
  if (!brand.paperclipCompanyId || !paperclip.paperclipEnabled()) return;
  const remote = await paperclip.listApprovals(brand.paperclipCompanyId);
  for (const a of remote) {
    const status = /approv/i.test(a.status) ? "approved" : /reject/i.test(a.status) ? "rejected" : "pending";
    await db().approval.upsert({
      where: { brandId_paperclipRef: { brandId, paperclipRef: a.id } },
      update: { status, title: a.title },
      create: { brandId, paperclipRef: a.id, title: a.title, team: "Paperclip", detail: a.detail as object, status },
    });
  }
}

export async function decide(approvalId: string, userId: string, decision: "approved" | "rejected") {
  const approval = await db().approval.findUnique({ where: { id: approvalId }, include: { brand: true } });
  if (!approval || approval.brand.userId !== userId) return null;
  if (approval.paperclipRef && !approval.paperclipRef.startsWith("kit:") && approval.brand.paperclipCompanyId && paperclip.paperclipEnabled()) {
    await paperclip.decideApproval(approval.brand.paperclipCompanyId, approval.paperclipRef, decision === "approved" ? "approve" : "reject");
  }
  return db().approval.update({ where: { id: approvalId }, data: { status: decision, decidedAt: new Date() } });
}
