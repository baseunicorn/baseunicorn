import { describe, expect, it } from "vitest";
import { AgentFrontMatter, ContentTrigger, PackFrontMatter, RuleFile, SkillFrontMatter, TeamFrontMatter, planRank } from "../src/content/schema";

describe("baseunicorn/v1 front-matter", () => {
  it("accepts the ARCHITECTURE §9 agent example", () => {
    const a = AgentFrontMatter.parse({
      name: "Inventory Planner", slug: "inventory-planner", title: "Inventory Planner", manager: "supply-lead", tier: "smart", plan: "starter",
      skills: ["reorder-planning", "demand-forecast"], tools: ["query_inventory", "draft_po"], connectors: ["shopify"],
      triggers: [{ on: "inventory.low_cover", when: "days_cover < 14", title: "Reorder check for {{variant}}" }, { cron: "0 9 * * 1", title: "Weekly stock review" }],
    });
    expect(a.triggers[1]).toEqual({ cron: "0 9 * * 1", title: "Weekly stock review", body: "" });
  });

  it("rejects legacy keys, unknown connectors and the free plan on agents", () => {
    const base = { name: "X", slug: "x", title: "X", manager: null, plan: "starter" };
    expect(AgentFrontMatter.safeParse({ ...base, reportsTo: null }).success).toBe(false);
    expect(AgentFrontMatter.safeParse({ ...base, connectors: ["myspace"] }).success).toBe(false);
    expect(AgentFrontMatter.safeParse({ ...base, plan: "free" }).success).toBe(false);
    expect(AgentFrontMatter.safeParse({ ...base, slug: "Bad Slug" }).success).toBe(false);
  });

  it("needs exactly one of on/cron per trigger, and `when` only on events", () => {
    expect(ContentTrigger.safeParse({ title: "Nothing" }).success).toBe(false);
    expect(ContentTrigger.safeParse({ on: "a.b", cron: "0 8 * * *", title: "Both" }).success).toBe(false);
    expect(ContentTrigger.safeParse({ cron: "0 8 * * *", when: "x > 1", title: "Cron with when" }).success).toBe(false);
  });

  it("parses teams, skills, packs and rules", () => {
    expect(TeamFrontMatter.parse({ name: "CX", slug: "cx", description: "Support", manager: "cx-lead", members: ["support-agent"] }).tags).toEqual([]);
    expect(SkillFrontMatter.safeParse({ name: "x", slug: "x", description: "d", status: "wip", approval: "none" }).success).toBe(false);
    expect(PackFrontMatter.parse({ name: "p", slug: "p", description: "d", country: "IN", category: ["food"], version: "0.1.0", as_of: new Date("2026-12-02") }).as_of).toBe("2026-12-02");
    expect(RuleFile.safeParse([{ id: "R1", title: "t", severity: "blocker", status: "verified", source: "not a url" }]).success).toBe(false);
  });

  it("orders plans", () => {
    expect(planRank("free") < planRank("starter") && planRank("starter") < planRank("growth") && planRank("growth") < planRank("scale")).toBe(true);
  });
});
