import { spawnSync } from "node:child_process";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { checkContent, readCompany, triggerKey } from "../src/content/compile";
import { compiledContent, fileContent } from "../src/content";
import { BUILTIN_TOOLS } from "../src/tools";
import { PLANNED_TOOL_NAMES } from "../src/tools/planned";

const ROOT = path.resolve(__dirname, "../../..");
const BROKEN = path.join(__dirname, "fixtures", "broken-company");
const opts = { builtTools: new Set(BUILTIN_TOOLS.map((t) => t.name)), plannedTools: PLANNED_TOOL_NAMES };
const check = (root: string) => {
  const { content, problems } = readCompany(root);
  const report = checkContent(content, opts);
  return { content, report, messages: [...problems, ...report.errors].map((p) => `${p.file}: ${p.message}`) };
};

describe("content:check", () => {
  it("passes on company/", () => {
    const { content, messages } = check(ROOT);
    expect(messages).toEqual([]);
    expect(content.agents).toHaveLength(34);
    expect(content.teams).toHaveLength(12);
    expect(content.skills).toHaveLength(106);
    expect(content.packs).toHaveLength(2);
  });

  it("fails the broken fixture with one clear message per fault", () => {
    const { messages } = check(BROKEN);
    const expected = [
      /lowly\/AGENTS\.md: connectors\.0: Invalid option/, // missing connector
      /looper-a\/AGENTS\.md: missing skill "no-such-skill"/,
      /looper-a\/AGENTS\.md: unknown tool "no_such_tool"/,
      /looper-a\/AGENTS\.md: plan "starter" is below the "growth" plan that tool "check_label" needs/,
      /looper-a\/AGENTS\.md: tool "shopify\.update_price" is not a valid tool name/,
      /looper-a\/AGENTS\.md: triggers\[0\]: unknown event "order\.teleported"/,
      /looper-a\/AGENTS\.md: triggers\[1\]: invalid cron "every morning"/,
      /looper-a\/AGENTS\.md: manager cycle: looper-a → looper-b → looper-a/,
      /label\.yaml: rule XX-LBL-001 is verified but has no source/,
    ];
    for (const re of expected) expect(messages.some((m) => re.test(m)), `expected a message matching ${re}\n${messages.join("\n")}`).toBe(true);
  });

  it("fails when a plan's agents need more connectors than the plan allows (Starter = Shopify + 2)", () => {
    const { content } = readCompany(ROOT);
    const ceo = content.agents.find((a) => a.slug === "brand-ceo")!;
    ceo.connectors = ["shopify", "shiprocket", "meta_ads", "google_ads"];
    const { errors } = checkContent(content, opts);
    expect(errors.map((e) => e.message)).toContain("the starter plan allows 3 connectors but its agents need 4 (google_ads, meta_ads, shiprocket, shopify); move an agent up a plan or drop a connector");
  });

  it("the CLI exits 1 on the broken fixture and 0 on company/", () => {
    const tsx = path.join(ROOT, "node_modules", ".bin", "tsx");
    const bad = spawnSync(tsx, ["scripts/content.ts", "check", "--root", BROKEN], { cwd: ROOT, encoding: "utf8" });
    expect(bad.status).toBe(1);
    expect(bad.stderr).toMatch(/manager cycle/);
    const good = spawnSync(tsx, ["scripts/content.ts", "check"], { cwd: ROOT, encoding: "utf8" });
    expect(good.status, good.stderr).toBe(0);
  }, 30_000);
});

describe("content loader", () => {
  it("compiled content.json matches company/ on disk (run pnpm content:build if this fails)", () => {
    const disk = fileContent(ROOT);
    const built = compiledContent();
    expect(built.agents().map((a) => [a.slug, a.contentVersion])).toEqual(disk.agents().map((a) => [a.slug, a.contentVersion]));
    expect(built.skill("demand-forecast")?.body).toBe(disk.skill("demand-forecast")?.body);
  });

  it("serves agents, teams, triggers, skills and packs", () => {
    const c = fileContent(ROOT);
    expect(c.agent("brand-ceo")?.manager).toBeNull();
    expect(c.agentBody("inventory-planner")).toMatch(/## Mission/);
    expect(c.teams().find((t) => t.slug === "sourcing")?.members).toContain("inventory-planner");
    expect(c.skill("demand-forecast")?.status).toMatch(/draft|ready/);
    expect(c.packs().map((p) => p.slug)).toEqual(["global-packaged-goods", "in-food-supplements"]);
    expect(c.triggers().every((t) => typeof t.agentSlug === "string")).toBe(true);
    expect(c.skill("../etc")).toBeNull();
  });

  it("the v1 ops agents (ARCHITECTURE §7.4) are on Starter with their routines", () => {
    const c = fileContent(ROOT);
    const on = (slug: string) => c.triggers(slug).map((t) => t.on ?? `cron ${t.cron}`);
    for (const a of ["brand-ceo", "chief-of-staff", "data-analyst", "inventory-planner", "logistics-coordinator", "support-agent", "accountant", "performance-marketer"]) expect(c.agent(a)?.plan, a).toBe("starter");
    expect(on("chief-of-staff")).toEqual(["cron 0 8 * * *"]);
    expect(on("inventory-planner")).toContain("inventory.low_cover");
    expect(on("logistics-coordinator")).toEqual(["order.ndr_raised", "orders.rto_spike"]);
    expect(on("support-agent")).toEqual(["ticket.created"]);
    expect(on("performance-marketer")).toEqual(["ads.spend_spike", "ads.roas_drop"]);
    expect(c.agent("inventory-planner")?.tools).toContain("draft_po");
  });

  it("gives each content trigger a stable key", () => {
    expect(triggerKey("inventory-planner", { on: "inventory.low_cover", when: "days_cover  < 14" })).toBe("content:inventory-planner:on:inventory.low_cover:days_cover < 14");
    expect(triggerKey("chief-of-staff", { cron: "0 8 * * *" })).toBe("content:chief-of-staff:cron:0 8 * * *");
  });
});
