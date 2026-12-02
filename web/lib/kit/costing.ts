import { type Category, type Country, defaultBudget, defaultPrice, formatMoney, taxRateFor } from "../catalog";

export type ChannelRow = {
  key: "d2c" | "marketplace" | "quick" | "retail";
  channel: string;
  sellingPrice: number;
  netRevenue: number;
  channelFees: number;
  fulfilment: number;
  landed: number;
  cm1: number;
  cm1Pct: number;
  marketing: number;
  cm2: number;
  cm2Pct: number;
  verdict: "healthy" | "thin" | "loss";
  notes: string;
};

export type CostModel = {
  currency: string;
  symbol: string;
  mrp: number;
  mrpSuggested: boolean;
  taxName: string;
  taxRate: number;
  taxInclusive: boolean;
  unit: { product: number; packaging: number; inbound: number; landed: number };
  landedToMrp: number;
  channels: ChannelRow[];
  firstBatch: { budget: number; batchSpend: number; units: number; note: string };
  assumptions: { label: string; value: string; note: string }[];
};

const r2 = (n: number) => Math.round(n * 100) / 100;

function verdictFor(cm2Pct: number): ChannelRow["verdict"] {
  if (cm2Pct >= 15) return "healthy";
  if (cm2Pct >= 5) return "thin";
  return "loss";
}

export function buildCostModel(opts: {
  country: Country;
  category: Category;
  mrp?: number;
  budget?: number;
  codShare?: number; // %
  rtoRate?: number; // %
  adShare?: number; // %
  /** Per-unit overrides from real quotes (local currency). */
  productCost?: number;
  packagingCost?: number;
}): CostModel {
  const { country, category } = opts;
  const mrpSuggested = !opts.mrp;
  const mrp = opts.mrp && opts.mrp > 0 ? opts.mrp : defaultPrice(country, category);
  const t = taxRateFor(country, category) / 100;
  const net = (price: number) => (country.taxInclusive ? price / (1 + t) : price);

  const product = opts.productCost !== undefined && opts.productCost >= 0 ? opts.productCost : mrp * category.cogsShare;
  const packaging = opts.packagingCost !== undefined && opts.packagingCost >= 0 ? opts.packagingCost : mrp * category.packShare;
  const inbound = (product + packaging) * 0.03;
  const landed = product + packaging + inbound;
  const unitsPerOrder = 1.3;

  const codShare = (opts.codShare ?? (country.codCommon ? 50 : 0)) / 100;
  const rtoRate = (opts.rtoRate ?? (country.code === "IN" ? 25 : 3)) / 100;
  const adShare = (opts.adShare ?? 25) / 100;

  const rows: ChannelRow[] = [];
  const push = (row: Omit<ChannelRow, "cm1" | "cm1Pct" | "cm2" | "cm2Pct" | "verdict">) => {
    const cm1 = row.netRevenue - row.channelFees - row.fulfilment - row.landed;
    const cm2 = cm1 - row.marketing;
    const cm1Pct = row.netRevenue ? (cm1 / row.netRevenue) * 100 : 0;
    const cm2Pct = row.netRevenue ? (cm2 / row.netRevenue) * 100 : 0;
    rows.push({ ...row, cm1: r2(cm1), cm1Pct: Math.round(cm1Pct), cm2: r2(cm2), cm2Pct: Math.round(cm2Pct), verdict: verdictFor(cm2Pct), sellingPrice: r2(row.sellingPrice), netRevenue: r2(row.netRevenue), channelFees: r2(row.channelFees), fulfilment: r2(row.fulfilment), landed: r2(row.landed), marketing: r2(row.marketing) });
  };

  // D2C
  {
    const sp = mrp * 0.9;
    const nr = net(sp);
    const ship = country.shipPerOrder / unitsPerOrder;
    const rtoCost = codShare * rtoRate * (country.shipPerOrder * 2) / unitsPerOrder; // forward + reverse freight on returned COD orders
    push({
      key: "d2c", channel: "D2C website", sellingPrice: sp, netRevenue: nr,
      channelFees: sp * country.pgFee, fulfilment: ship + rtoCost + nr * 0.02, landed,
      marketing: nr * adShare,
      notes: `10% average discount, ${Math.round(country.pgFee * 1000) / 10}% gateway, ${formatMoney(country.shipPerOrder, country)} shipping per order (${unitsPerOrder} units/order)${codShare ? `, RTO provision for ${Math.round(codShare * 100)}% COD at ${Math.round(rtoRate * 100)}% RTO` : ""}, ads at ${Math.round(adShare * 100)}% of revenue.`,
    });
  }
  // Marketplace
  {
    const sp = mrp * 0.85;
    const nr = net(sp);
    const referral = country.code === "IN" ? category.amazonReferralIN || 0.12 : 0.15;
    push({
      key: "marketplace", channel: country.marketplaces[0] ?? "Marketplace", sellingPrice: sp, netRevenue: nr,
      channelFees: sp * referral + country.marketplaceFixed * 0.35, fulfilment: country.marketplaceFixed * 0.65, landed,
      marketing: nr * 0.12,
      notes: `15% off MRP, ~${Math.round(referral * 100)}% referral fee plus fixed closing/fulfilment of ${formatMoney(country.marketplaceFixed, country)}, sponsored ads at 12% of revenue. Check the current fee card for your exact category.`,
    });
  }
  // Quick commerce
  if (category.quickCommerceFit !== "weak") {
    const sp = mrp * 0.95;
    const nr = net(sp);
    const platformMargin = 0.3;
    push({
      key: "quick", channel: country.quickCommerce[0] ?? "Quick commerce", sellingPrice: sp, netRevenue: nr,
      channelFees: nr * platformMargin, fulfilment: landed * 0.04 + nr * 0.02, landed,
      marketing: nr * 0.08,
      notes: "Platform margin ~30% of net selling price (negotiated, 25–35% typical), inbound freight to the platform warehouse, ~2% shrinkage/expiry, visibility ads at 8%.",
    });
  }
  // Retail / distribution
  {
    const nr = net(mrp);
    const brandRevenue = nr * (1 - country.retailMargin) * (1 - country.distributorMargin);
    push({
      key: "retail", channel: "Retail via distributor", sellingPrice: mrp, netRevenue: nr,
      channelFees: nr - brandRevenue, fulfilment: brandRevenue * 0.03, landed,
      marketing: brandRevenue * 0.05,
      notes: `Retailer margin ${Math.round(country.retailMargin * 100)}% and distributor ${Math.round(country.distributorMargin * 100)}% taken off the net price, 3% freight, 5% trade schemes.`,
    });
  }

  const budget = opts.budget && opts.budget > 0 ? opts.budget : defaultBudget(country);
  const batchSpend = budget * 0.4;
  const units = Math.floor(batchSpend / landed);

  return {
    currency: country.currency,
    symbol: country.symbol,
    mrp: r2(mrp),
    mrpSuggested,
    taxName: country.taxName,
    taxRate: Math.round(t * 1000) / 10,
    taxInclusive: country.taxInclusive,
    unit: { product: r2(product), packaging: r2(packaging), inbound: r2(inbound), landed: r2(landed) },
    landedToMrp: Math.round((landed / mrp) * 1000) / 10,
    channels: rows,
    firstBatch: {
      budget, batchSpend: r2(batchSpend), units,
      note: `40% of a ${formatMoney(budget, country)} launch budget goes to the first batch. The rest covers testing, licences, design, the store and the first 60 days of marketing.`,
    },
    assumptions: [
      opts.productCost !== undefined
        ? { label: "Product cost", value: formatMoney(product, country), note: "Your figure." }
        : { label: "Product cost", value: `${Math.round(category.cogsShare * 100)}% of MRP`, note: `Typical target for ${category.name.toLowerCase()}. Replace with your CM quote.` },
      opts.packagingCost !== undefined
        ? { label: "Packaging + labelling", value: formatMoney(packaging, country), note: "Your figure." }
        : { label: "Packaging + labelling", value: `${Math.round(category.packShare * 100)}% of MRP`, note: "Replace with packaging RFQ quotes." },
      { label: "Inbound freight", value: "3% of product + packaging", note: "CM to warehouse." },
      { label: `${country.taxName}`, value: `${Math.round(t * 1000) / 10}% ${country.taxInclusive ? "(inside the shelf price)" : "(added at checkout)"}`, note: country.code === "IN" ? "Assumed rate — confirm the HSN code and rate with your CA." : "Confirm with your accountant." },
      { label: "Ad spend (D2C)", value: `${Math.round(adShare * 100)}% of revenue`, note: "Early-stage blended figure. Your real CAC replaces this after 30 days." },
    ],
  };
}

export function costModelMarkdown(m: CostModel, country: Country): string {
  const f = (n: number) => formatMoney(n, country);
  const lines = [
    `MRP ${f(m.mrp)}${m.mrpSuggested ? " (suggested — you didn't set one)" : ""} · ${m.taxName} ${m.taxRate}% · landed cost ${f(m.unit.landed)} (${m.landedToMrp}% of MRP)`,
    "",
    "| Channel | Selling price | Net revenue | Channel fees | Fulfilment | Landed cost | CM1 | Marketing | CM2 | Verdict |",
    "|---|---|---|---|---|---|---|---|---|---|",
    ...m.channels.map((c) => `| ${c.channel} | ${f(c.sellingPrice)} | ${f(c.netRevenue)} | ${f(c.channelFees)} | ${f(c.fulfilment)} | ${f(c.landed)} | ${f(c.cm1)} (${c.cm1Pct}%) | ${f(c.marketing)} | ${f(c.cm2)} (${c.cm2Pct}%) | ${c.verdict} |`),
    "",
    `First batch: ~${m.firstBatch.units.toLocaleString()} units for ${f(m.firstBatch.batchSpend)}. ${m.firstBatch.note}`,
    "",
    "Assumptions: " + m.assumptions.map((a) => `${a.label} ${a.value} (${a.note})`).join("; "),
  ];
  return lines.join("\n");
}
