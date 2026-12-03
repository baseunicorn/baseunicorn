import { categoryBySlug, countryByCode } from "@baseunicorn/core/catalog";
import { buildCostModel } from "@baseunicorn/core/kit/costing";
import { KitExplorer, type ExplorerKit } from "./kit-explorer";

/**
 * Four sample brand kits. The money figures are computed here from the same costing engine the kit
 * page uses (India, no MRP or budget given), so the cards can never drift from the real kits. Names,
 * rule counts and regulators come from the engine's output for the same idea (useAI:false).
 */
const SAMPLES = [
  { idea: "Protein coffee for gym-goers", category: "supplements", name: "Protora", pack: "tub", rules: 22, regulator: "FSSAI", regulatorWhat: "India's food safety regulator. Protein products are sold as food.", take: "Healthy margins on every channel. Start on your own website, then add shops once people re-order." },
  { idea: "Millet cookies for kids' tiffin", category: "food-beverage", name: "Millio", pack: "box", rules: 21, regulator: "FSSAI", regulatorWhat: "India's food safety regulator. Snacks need an FSSAI licence and a food label.", take: "At ₹299 your own website barely breaks even once delivery is paid. Quick-commerce apps and shops carry this brand." },
  { idea: "Fragrance-free sunscreen for oily skin", category: "beauty", name: "Fragio", pack: "tube", rules: 8, regulator: "CDSCO", regulatorWhat: "India's drugs and cosmetics regulator. Sunscreen is a cosmetic, not a food.", take: "Different licence from food brands. Quick-commerce apps pay you slightly more per tube than your own store." },
  { idea: "Ashwagandha sleep gummies", category: "wellness-ayurveda", name: "Ashwora", pack: "jar", rules: 22, regulator: "AYUSH", regulatorWhat: "The ministry for Ayurveda. Herbal gummies can fall under AYUSH or FSSAI.", take: "Decide AYUSH or FSSAI first. It changes your label, what you may claim and which factory can make it." },
] as const;

const kitHref = (idea: string, category: string) =>
  `/kit/s_${Buffer.from(JSON.stringify({ path: "idea", idea, country: "IN", category })).toString("base64url")}`;

export function SampleKits() {
  const country = countryByCode("IN");
  const kits: ExplorerKit[] = SAMPLES.map((s) => {
    const m = buildCostModel({ country, category: categoryBySlug(s.category) });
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
    };
  });
  return <KitExplorer kits={kits} />;
}
