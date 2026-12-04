/**
 * Unit economics. Deterministic code calculates money (IDEA.md law 5): the agent supplies the inputs it was given,
 * this tool does the maths, and the agent reports the numbers it got back.
 */
import { z } from "zod";
import { categoryBySlug, CATEGORIES, countryByCode } from "../catalog";
import { buildCostModel } from "../kit/costing";
import { defineTool } from "./define";

export const costToMrpTool = defineTool({
  name: "cost_to_mrp",
  description:
    "Cost-to-MRP for one SKU: landed unit cost, then net revenue, channel fees, fulfilment, CM1 and CM2 (after marketing) per channel (D2C, marketplace, quick commerce, retail) with a healthy/thin/loss verdict. Money in major units of the country's currency. Anything not given uses the category default and is listed under assumptions.",
  input: z.object({
    country: z.string().length(2).describe("ISO-2 country code, e.g. IN"),
    category: z.enum(CATEGORIES.map((c) => c.slug) as [string, ...string[]]),
    mrp: z.number().positive().describe("MRP / list price, major units, tax-inclusive where the country prints MRP"),
    product_cost: z.number().nonnegative().optional().describe("Product cost per unit from the quote, major units"),
    packaging_cost: z.number().nonnegative().optional().describe("Packaging cost per unit, major units"),
    cod_share: z.number().min(0).max(100).optional().describe("% of D2C orders paid cash on delivery"),
    rto_rate: z.number().min(0).max(100).optional().describe("% of COD orders returned to origin"),
    ad_share: z.number().min(0).max(100).optional().describe("D2C ad spend as % of revenue"),
  }),
  risk: "read",
  brandless: true,
  summarize: (i) => `Cost-to-MRP at ${i.mrp} (${i.category}, ${i.country})`,
  run: async (i) => {
    const m = buildCostModel({
      country: countryByCode(i.country.toUpperCase()),
      category: categoryBySlug(i.category),
      mrp: i.mrp,
      productCost: i.product_cost,
      packagingCost: i.packaging_cost,
      codShare: i.cod_share,
      rtoRate: i.rto_rate,
      adShare: i.ad_share,
    });
    return {
      currency: m.currency,
      mrp: m.mrp,
      tax: `${m.taxName} ${m.taxRate}%${m.taxInclusive ? " (inclusive)" : ""}`,
      unit: m.unit,
      landed_to_mrp_pct: Math.round(m.landedToMrp * 10) / 10,
      channels: m.channels.map(({ key, channel, sellingPrice, netRevenue, channelFees, fulfilment, landed, cm1, cm1Pct, marketing, cm2, cm2Pct, verdict }) => ({ key, channel, sellingPrice, netRevenue, channelFees, fulfilment, landed, cm1, cm1Pct, marketing, cm2, cm2Pct, verdict })),
      assumptions: m.assumptions,
    };
  },
});

export const PRICING_TOOLS = [costToMrpTool];
