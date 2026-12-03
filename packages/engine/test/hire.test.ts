import { beforeEach, describe, expect, it } from "vitest";
import { fileContent } from "@baseunicorn/core/content";
import { db } from "@baseunicorn/core/db";
import type { PlanName } from "@baseunicorn/core/plans";
import { hasTestDb, resetDb } from "./db";
import { hire } from "../src/hire";

const content = fileContent();
const STARTER = ["accountant", "brand-ceo", "chief-of-staff", "cx-lead", "data-analyst", "finance-lead", "inventory-planner", "logistics-coordinator", "ops-lead", "performance-marketer", "support-agent"];
const cloud = { billing: true };
const selfhost = { billing: false };

async function brandOn(plan: PlanName, trialEndsAt: Date | null = null) {
  const ws = await db().workspace.create({ data: { name: "Test", plan, trialEndsAt } });
  return db().brand.create({ data: { workspaceId: ws.id, name: "Vitalo", country: "IN", category: "supplements", currency: "INR", timezone: "Asia/Kolkata" } });
}
const agentsOf = async (brandId: string) => (await db().agent.findMany({ where: { brandId, enabled: true }, orderBy: { slug: "asc" } })).map((a) => a.slug);

describe.skipIf(!hasTestDb)("hire", () => {
  beforeEach(resetDb);

  it("Starter (cloud) hires the core-ops team and their routines; managers off-plan collapse to the CEO", async () => {
    const b = await brandOn("starter");
    const r = await hire(b.id, { content, caps: cloud });
    expect(r.plan).toBe("starter");
    expect(await agentsOf(b.id)).toEqual(STARTER);
    const ip = await db().agent.findUniqueOrThrow({ where: { brandId_slug: { brandId: b.id, slug: "inventory-planner" } } });
    expect(ip.managerSlug).toBe("brand-ceo"); // supply-lead is a Growth agent
    expect(ip.tools).toContain("draft_po");
    const support = await db().agent.findUniqueOrThrow({ where: { brandId_slug: { brandId: b.id, slug: "support-agent" } } });
    expect(support.managerSlug).toBe("cx-lead");
    const triggers = await db().trigger.findMany({ where: { brandId: b.id } });
    expect(triggers.map((t) => t.eventType ?? t.cron).sort()).toEqual(
      ["0 10 * * *", "0 8 * * *", "0 9 * * 1", "0 9 * * 1", "30 7 * * *", "ads.roas_drop", "ads.spend_spike", "inventory.low_cover", "order.ndr_raised", "orders.rto_spike", "payout.mismatch", "ticket.created"].sort(),
    );
    expect(triggers.find((t) => t.eventType === "inventory.low_cover")?.condition).toEqual({ expr: "days_cover < 14" });
  });

  it("Free hires nobody; Growth, Scale and self-host/desktop hire all 34", async () => {
    const free = await brandOn("free");
    expect((await hire(free.id, { content, caps: cloud })).hired).toEqual([]);
    for (const plan of ["growth", "scale"] as const) {
      const b = await brandOn(plan);
      expect((await hire(b.id, { content, caps: cloud })).hired).toHaveLength(34);
    }
    const local = await brandOn("free"); // plan ignored when billing is off
    const r = await hire(local.id, { content, caps: selfhost });
    expect(r.plan).toBe("scale");
    expect(r.hired).toHaveLength(34);
    expect((await db().agent.findUniqueOrThrow({ where: { brandId_slug: { brandId: local.id, slug: "inventory-planner" } } })).managerSlug).toBe("supply-lead");
  });

  it("a Starter workspace on trial gets Growth", async () => {
    const now = new Date("2026-12-04T00:00:00Z");
    const b = await brandOn("starter", new Date("2026-12-10T00:00:00Z"));
    expect((await hire(b.id, { content, caps: cloud, now })).plan).toBe("growth");
  });

  it("is idempotent and keeps the founder's switches and own triggers", async () => {
    const b = await brandOn("starter");
    const first = await hire(b.id, { content, caps: cloud });
    expect(first.created).toHaveLength(11);
    const ids = (await db().trigger.findMany({ where: { brandId: b.id }, orderBy: { id: "asc" } })).map((t) => t.id);
    await db().agent.update({ where: { brandId_slug: { brandId: b.id, slug: "accountant" } }, data: { enabled: false } });
    await db().trigger.updateMany({ where: { brandId: b.id, agentSlug: "support-agent" }, data: { enabled: false } });
    await db().trigger.create({ data: { brandId: b.id, agentSlug: "brand-ceo", kind: "cron", cron: "0 18 * * 5", title: "Friday wrap-up" } });

    const again = await hire(b.id, { content, caps: cloud });
    expect(again.created).toEqual([]);
    expect(await db().agent.count({ where: { brandId: b.id } })).toBe(11);
    expect((await db().trigger.findMany({ where: { brandId: b.id, key: { not: null } }, orderBy: { id: "asc" } })).map((t) => t.id)).toEqual(ids);
    expect((await db().agent.findUniqueOrThrow({ where: { brandId_slug: { brandId: b.id, slug: "accountant" } } })).enabled).toBe(false);
    expect((await db().trigger.findFirstOrThrow({ where: { brandId: b.id, agentSlug: "support-agent" } })).enabled).toBe(false);
    expect(await db().trigger.count({ where: { brandId: b.id, key: null } })).toBe(1);
  });

  it("downgrade switches off agents above the plan and removes their content triggers", async () => {
    const b = await brandOn("growth");
    await hire(b.id, { content, caps: cloud });
    await db().workspace.update({ where: { id: b.workspaceId }, data: { plan: "starter" } });
    const r = await hire(b.id, { content, caps: cloud });
    expect(r.switchedOff).toHaveLength(34 - 11);
    expect(await agentsOf(b.id)).toEqual(STARTER);
    expect(await db().trigger.count({ where: { brandId: b.id, agentSlug: { notIn: STARTER } } })).toBe(0);
    expect((await db().agent.findUniqueOrThrow({ where: { brandId_slug: { brandId: b.id, slug: "inventory-planner" } } })).managerSlug).toBe("brand-ceo");
  });
});
