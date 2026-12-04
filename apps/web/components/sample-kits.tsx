import { categoryBySlug, countryByCode } from "@baseunicorn/core/catalog";
import { buildCostModel } from "@baseunicorn/core/kit/costing";
import { KitExplorer, type ExplorerKit, type OpsRow } from "./kit-explorer";

/**
 * Four sample brands. "Launch" money figures are computed here from the same costing engine the kit
 * page uses (India, no MRP or budget given), so they never drift from the real kits. Names, rule
 * counts and regulators come from the engine's output for the same idea (useAI:false).
 *
 * "Run" rows illustrate the operating model (ARCHITECTURE §6–7): daily routines plus event-triggered
 * work by named agents, each at an autonomy level (ask / notify / auto). They are labelled as an
 * illustration on the page; quantities reuse the kit's own numbers.
 */
type Ctx = { units: number; spend: number; mrp: number; marketplace: string; quick: string };

const SAMPLES = [
  {
    idea: "Protein coffee for gym-goers", category: "supplements", name: "Protora", pack: "tub", unit: "tubs", rules: 22, regulator: "FSSAI",
    regulatorWhat: "India's food safety regulator. Protein products are sold as food.",
    take: "Healthy margins everywhere. Start on your own website, add shops once people re-order.",
    events: (c: Ctx): OpsRow[] => [
      { at: "11:40", team: "Sourcing", agent: "inventory-planner", what: `Reorder ${c.units.toLocaleString("en-IN")} tubs: stock runs out in 12 days`, mode: "ask", amount: c.spend },
      { at: "14:05", team: "Regulatory", agent: "compliance-officer", what: "Held back an ad that made a health claim", mode: "notify" },
      { at: "16:20", team: "Customer", agent: "support-agent", what: "Drafted replies to 9 'where is my order?' messages", mode: "ask" },
    ],
  },
  {
    idea: "Millet cookies for kids' tiffin", category: "food-beverage", name: "Millio", pack: "box", unit: "boxes", rules: 21, regulator: "FSSAI",
    regulatorWhat: "India's food safety regulator. Snacks need an FSSAI licence and a food label.",
    take: "Your own website barely breaks even at this price. Quick-commerce apps and shops carry this brand.",
    events: (c: Ctx): OpsRow[] => [
      { at: "09:15", team: "Commerce", agent: "commerce-lead", what: `List on ${c.quick} at ₹${c.mrp}`, mode: "ask" },
      { at: "12:30", team: "Fulfilment", agent: "logistics-coordinator", what: "Flagged 3 pin codes where deliveries keep failing", mode: "notify" },
      { at: "15:50", team: "Sourcing", agent: "inventory-planner", what: `Reorder ${c.units.toLocaleString("en-IN")} boxes before the school term`, mode: "ask", amount: c.spend },
    ],
  },
  {
    idea: "Fragrance-free sunscreen for oily skin", category: "beauty", name: "Fragio", pack: "tube", unit: "tubes", rules: 8, regulator: "CDSCO",
    regulatorWhat: "India's drugs and cosmetics regulator. Sunscreen is a cosmetic, not a food.",
    take: "Different licence from food brands. Quick-commerce pays slightly more per tube than your own store.",
    events: (c: Ctx): OpsRow[] => [
      { at: "10:05", team: "Commerce", agent: "marketplace-manager", what: `Fixed 2 gaps in your ${c.marketplace} listing`, mode: "ask" },
      { at: "13:40", team: "Customer", agent: "support-agent", what: "Answered 6 'how do I apply it?' questions", mode: "notify" },
      { at: "17:10", team: "Growth", agent: "retention-marketer", what: "Drafted a re-order email for 30-day buyers", mode: "ask" },
    ],
  },
  {
    idea: "Ashwagandha sleep gummies", category: "wellness-ayurveda", name: "Ashwora", pack: "jar", unit: "jars", rules: 22, regulator: "AYUSH",
    regulatorWhat: "The ministry for Ayurveda. Herbal gummies can fall under AYUSH or FSSAI.",
    take: "Decide AYUSH or FSSAI first. It changes your label, your claims and which factory can make it.",
    events: (): OpsRow[] => [
      { at: "09:40", team: "Regulatory", agent: "regulatory-lead", what: "Asked you to pick the licence route: AYUSH or FSSAI", mode: "ask" },
      { at: "12:15", team: "Sourcing", agent: "sourcing-manager", what: "Shortlisted 3 factories that hold the right licence", mode: "notify" },
      { at: "16:45", team: "Growth", agent: "performance-marketer", what: "Start ads at ₹2,000 a day, paused if returns drop", mode: "ask", amount: 2000 },
    ],
  },
] as const;

/** Every brand gets the same daily routines (ARCHITECTURE §7.4). */
const ROUTINES: OpsRow[] = [
  { at: "07:30", team: "Data", agent: "data-analyst", what: "Recorded yesterday's sales, margin and returns", mode: "auto" },
  { at: "08:00", team: "Leadership", agent: "chief-of-staff", what: "Sent your five-line morning brief", mode: "auto" },
  { at: "10:00", team: "Finance", agent: "accountant", what: "Matched yesterday's payouts to orders", mode: "auto" },
];

const kitHref = (idea: string, category: string) =>
  `/kit/s_${Buffer.from(JSON.stringify({ path: "idea", idea, country: "IN", category })).toString("base64url")}`;

export function SampleKits() {
  const country = countryByCode("IN");
  const kits: ExplorerKit[] = SAMPLES.map(({ events, ...s }) => {
    const m = buildCostModel({ country, category: categoryBySlug(s.category) });
    const ctx: Ctx = {
      units: m.firstBatch.units,
      spend: m.firstBatch.batchSpend,
      mrp: m.mrp,
      marketplace: m.channels.find((c) => c.key === "marketplace")?.channel ?? "marketplace",
      quick: m.channels.find((c) => c.key === "quick")?.channel ?? "quick commerce",
    };
    return {
      ...s,
      href: kitHref(s.idea, s.category),
      mrp: m.mrp,
      landed: m.unit.landed,
      taxName: m.taxName,
      batchUnits: m.firstBatch.units,
      batchSpend: m.firstBatch.batchSpend,
      channels: m.channels.map((c) => ({
        key: c.key, channel: c.channel, sellingPrice: c.sellingPrice, netRevenue: c.netRevenue, channelFees: c.channelFees,
        fulfilment: c.fulfilment, landed: c.landed, marketing: c.marketing, cm2: c.cm2, cm2Pct: c.cm2Pct,
      })),
      ops: [...ROUTINES, ...events(ctx)].sort((a, b) => a.at.localeCompare(b.at)),
    };
  });
  return <KitExplorer kits={kits} />;
}
