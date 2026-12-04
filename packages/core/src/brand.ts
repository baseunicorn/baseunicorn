/**
 * Workspaces and brands. Every brand belongs to a workspace; a user sees a brand only through a Membership.
 * Every brand query here is scoped by brandId AND the caller's membership.
 */
import { countryByCode } from "./catalog";
import { db } from "./db";
import { TRIAL } from "./plans";
import { caps } from "./runtime";
import type { LaunchPlan } from "./kit/engine";
import type { NameOption } from "./kit/names";
import type { StoredKit } from "./kit/store";

/** The user's first workspace where they are owner; created on first use ("<email>'s brands"). */
export async function personalWorkspace(userId: string) {
  const m = await db().membership.findFirst({ where: { userId, role: "owner" }, orderBy: { createdAt: "asc" }, include: { workspace: true } });
  if (m) return m.workspace;
  const user = await db().user.findUniqueOrThrow({ where: { id: userId } });
  // Cloud: every new workspace starts a 14-day Growth trial (TRIAL in plans.ts). Without billing nothing is limited anyway.
  const trialEndsAt = caps().billing ? new Date(Date.now() + TRIAL.days * 86_400_000) : null;
  return db().workspace.create({
    data: { name: `${user.name ?? user.email.split("@")[0]}'s brands`, trialEndsAt, memberships: { create: { userId, role: "owner" } } },
  });
}

const memberOf = (userId: string) => ({ workspace: { memberships: { some: { userId } } } });

export function brandsForUser(userId: string) {
  return db().brand.findMany({ where: memberOf(userId), orderBy: { createdAt: "desc" } });
}

/** A brand the user can see, or null. */
export function brandForUser(brandId: string, userId: string) {
  return db().brand.findFirst({ where: { id: brandId, ...memberOf(userId) }, include: { kit: true } });
}

export type Role = "owner" | "admin" | "member";
const RANK: Record<Role, number> = { member: 0, admin: 1, owner: 2 };

/** The brand and the caller's role in its workspace, if the role is at least `min`; else null. */
export async function brandAccess(brandId: string, userId: string, min: Role = "member") {
  const brand = await db().brand.findUnique({ where: { id: brandId }, include: { workspace: { include: { memberships: { where: { userId } } } } } });
  const m = brand?.workspace.memberships[0];
  if (!brand || !m || RANK[m.role] < RANK[min]) return null;
  return { brand, role: m.role as Role, workspace: brand.workspace };
}

/** A brand the user may connect stores to and change settings for (workspace owner or admin), or null. */
export function brandForManager(brandId: string, userId: string) {
  return db().brand.findFirst({ where: { id: brandId, workspace: { memberships: { some: { userId, role: { in: ["owner", "admin"] } } } } } });
}

/** Steps in the kit's 30-day launch plan that need the founder's approval (read-only until the engine lands). */
export function launchApprovals(kit: Pick<StoredKit, "sections">) {
  const launch = kit.sections.find((s) => s.key === "launch")?.data as LaunchPlan | undefined;
  return (launch?.weeks ?? []).flatMap((w) => w.tasks.filter((t) => t.approval).map((t) => ({ week: w.week, theme: w.theme, task: t.task, team: t.team })));
}

export async function createBrandFromKit(kit: StoredKit, userId: string, chosenName?: string) {
  const existing = await db().brand.findFirst({ where: { kitId: kit.id, ...memberOf(userId) } });
  if (existing) return existing;
  const names = (kit.sections.find((s) => s.key === "names")?.data as { options?: NameOption[] } | undefined)?.options ?? [];
  const name = (chosenName || (kit.input.path === "brand" ? kit.input.brandName || kit.input.productName : names[0]?.name) || kit.title).slice(0, 80);
  const workspace = await personalWorkspace(userId);
  const country = countryByCode(kit.input.country);
  return db().brand.create({
    data: { workspaceId: workspace.id, kitId: kit.id, name, country: kit.input.country, category: kit.input.category, currency: country.currency, channels: kit.input.path === "brand" ? kit.input.channels : [] },
  });
}
