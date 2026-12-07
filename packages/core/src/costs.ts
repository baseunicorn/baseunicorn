/**
 * Product costs (V2-1; SPEC_v2 §6.2). The founder's or the books' per-unit cost of a SKU, effective-dated.
 * It wins over the store's unit-cost field: Shopify's cost never silently overwrites a finance-approved COGS.
 * Landed unit cost = the active `cogs` component (else the store's cost) + every other active per-unit kind.
 * All maths here is integer minor units; amounts are parsed from text without floats.
 */
import { z } from "zod";
import { db } from "./db";
import { minorExponent } from "./money";

export const CostKind = z.enum(["cogs", "packaging", "inbound_freight", "other"]);
export type CostKind = z.infer<typeof CostKind>;
export const CostConfidence = z.enum(["verified", "estimated"]);
export type CostConfidence = z.infer<typeof CostConfidence>;

/** A cost with no start date applies to every past order too. */
export const FROM_THE_START = new Date("2000-01-01T00:00:00.000Z");

export const CostComponentInput = z.object({
  sku: z.string().trim().min(1).max(100),
  kind: CostKind.default("cogs"),
  amountMinor: z.number().int().nonnegative(),
  currency: z.string().trim().length(3).transform((c) => c.toUpperCase()),
  effectiveFrom: z.coerce.date().default(FROM_THE_START),
  confidence: CostConfidence.default("verified"),
  note: z.string().max(500).default(""),
});
export type CostComponentInput = z.input<typeof CostComponentInput>;
export type CostComponentRow = z.output<typeof CostComponentInput>;

export const COST_KIND_LABEL: Record<CostKind, string> = {
  cogs: "Product cost (COGS)",
  packaging: "Packaging per unit",
  inbound_freight: "Inbound freight per unit",
  other: "Other per unit",
};

export class CostError extends Error {}

/** "1,234.5" or "₹ 1234.50" → minor units, exactly. Null when it isn't a non-negative amount with at most the currency's decimals. */
export function parseAmount(text: string, currency: string): number | null {
  const t = text.replace(/[\s,₹$€£]/g, "").replace(/^(INR|USD|EUR|GBP|Rs\.?)/i, "");
  const m = /^(\d+)(?:\.(\d+))?$/.exec(t);
  if (!m) return null;
  const exp = minorExponent(currency);
  const frac = (m[2] ?? "").replace(/0+$/, "");
  if (frac.length > exp) return null;
  const minor = Number(m[1]) * 10 ** exp + (exp ? Number(frac.padEnd(exp, "0")) : 0);
  return Number.isSafeInteger(minor) ? minor : null;
}

/** Splits one CSV line, honouring double quotes ("a, b" and "" escapes). */
function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (quoted && c === '"' && line[i + 1] === '"') {
      cur += '"';
      i++;
    } else if (c === '"') {
      quoted = !quoted;
    } else if (!quoted && c === ",") {
      out.push(cur.trim());
      cur = "";
    } else {
      cur += c;
    }
  }
  out.push(cur.trim());
  return out;
}

const HEADER_ALIASES: Record<string, string> = {
  sku: "sku", sku_code: "sku", variant_sku: "sku",
  amount: "amount", cost: "amount", unit_cost: "amount", cost_per_unit: "amount",
  kind: "kind", type: "kind",
  currency: "currency",
  effective_from: "effective_from", from: "effective_from", valid_from: "effective_from",
  confidence: "confidence",
  note: "note", notes: "note",
};

/**
 * Parses a cost sheet. Header row required; needs `sku` and `amount` (or `cost` / `unit_cost`).
 * Optional: kind (cogs|packaging|inbound_freight|other, default cogs), currency (default the brand's),
 * effective_from (YYYY-MM-DD, default: applies to all past orders), confidence (verified|estimated), note.
 * Amounts are in major units (₹ 412.50). Bad rows are reported by line and skipped; nothing is guessed.
 */
export function parseCostCsv(text: string, brandCurrency: string) {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/);
  const rows: CostComponentRow[] = [];
  const errors: { line: number; message: string }[] = [];
  const headerAt = lines.findIndex((l) => l.trim() !== "");
  if (headerAt < 0) return { rows, errors: [{ line: 1, message: "The file is empty." }] };
  const header = splitCsvLine(lines[headerAt]).map((h) => HEADER_ALIASES[h.toLowerCase().replace(/[\s-]+/g, "_")] ?? "");
  if (!header.includes("sku") || !header.includes("amount")) return { rows, errors: [{ line: headerAt + 1, message: "The first row must name the columns, including sku and amount (or cost)." }] };

  for (let i = headerAt + 1; i < lines.length; i++) {
    if (lines[i].trim() === "") continue;
    const cells = splitCsvLine(lines[i]);
    const get = (k: string) => {
      const at = header.indexOf(k);
      return at < 0 ? "" : (cells[at] ?? "");
    };
    const line = i + 1;
    const currency = (get("currency") || brandCurrency).toUpperCase();
    const amountMinor = parseAmount(get("amount"), currency);
    if (amountMinor == null) {
      errors.push({ line, message: `"${get("amount")}" is not an amount in ${currency}.` });
      continue;
    }
    const from = get("effective_from");
    if (from && !/^\d{4}-\d{2}-\d{2}$/.test(from)) {
      errors.push({ line, message: `effective_from "${from}" must be a date like 2026-04-01.` });
      continue;
    }
    const parsed = CostComponentInput.safeParse({
      sku: get("sku"),
      kind: (get("kind") || "cogs").toLowerCase().replace(/[\s-]+/g, "_"),
      amountMinor,
      currency,
      effectiveFrom: from ? new Date(`${from}T00:00:00.000Z`) : undefined,
      confidence: (get("confidence") || "verified").toLowerCase(),
      note: get("note"),
    });
    if (!parsed.success) errors.push({ line, message: parsed.error.issues.map((x) => `${x.path.join(".") || "row"}: ${x.message}`).join("; ") });
    else rows.push(parsed.data);
  }
  return { rows, errors };
}

/** What `landedUnitCost` needs from a stored component. */
export type CostEntry = { kind: CostKind; amountMinor: number; effectiveFrom: Date; effectiveTo: Date | null; confidence: CostConfidence };

/** For each kind, the component in force at `at` (latest start ≤ at, not yet ended). */
export function activeComponents(entries: CostEntry[], at: Date): CostEntry[] {
  const best = new Map<CostKind, CostEntry>();
  for (const e of entries) {
    if (e.effectiveFrom > at || (e.effectiveTo && e.effectiveTo <= at)) continue;
    const cur = best.get(e.kind);
    if (!cur || e.effectiveFrom > cur.effectiveFrom) best.set(e.kind, e);
  }
  return [...best.values()];
}

export type LandedCost = {
  unitCostMinor: number | null;
  /** Where the base cost came from: the cost book, the store's unit-cost field, or nowhere. */
  source: "cost_book" | "store" | null;
  confidence: CostConfidence | null;
};

/** Landed per-unit cost at `at`: the cost book's COGS (else the store's), plus packaging, freight and other per-unit costs. */
export function landedUnitCost(entries: CostEntry[], at: Date, storeCostMinor: number | null): LandedCost {
  const active = activeComponents(entries, at);
  const cogs = active.find((e) => e.kind === "cogs");
  const base = cogs?.amountMinor ?? storeCostMinor;
  if (base == null) return { unitCostMinor: null, source: null, confidence: null };
  const extras = active.filter((e) => e.kind !== "cogs").reduce((s, e) => s + e.amountMinor, 0);
  return {
    unitCostMinor: base + extras,
    source: cogs ? "cost_book" : "store",
    confidence: active.some((e) => e.confidence === "estimated") ? "estimated" : "verified",
  };
}

// ── Database

export type CostBook = Map<string, CostEntry[]>;

/** Every cost component of the brand, by SKU. Small (SKUs × kinds × price changes), so loaded once per calculation. */
export async function loadCostBook(brandId: string): Promise<CostBook> {
  const rows = await db().costComponent.findMany({ where: { brandId }, select: { sku: true, kind: true, amountMinor: true, effectiveFrom: true, effectiveTo: true, confidence: true } });
  const book: CostBook = new Map();
  for (const r of rows) {
    const list = book.get(r.sku) ?? [];
    list.push({ ...r, confidence: CostConfidence.catch("verified").parse(r.confidence) });
    book.set(r.sku, list);
  }
  return book;
}

export const unitCostFrom = (book: CostBook, sku: string | null | undefined, at: Date, storeCostMinor: number | null): LandedCost =>
  landedUnitCost((sku && book.get(sku)) || [], at, storeCostMinor);

/**
 * Saves cost components. A new component closes the open one of the same SKU and kind that started earlier,
 * and ends where a later one already starts, so history stays a clean timeline. Same SKU, kind and start = update.
 * Currency must be the brand's: we don't convert.
 */
export async function saveCostComponents(brandId: string, input: CostComponentInput[], meta: { source: string; createdBy: string }) {
  const brand = await db().brand.findUniqueOrThrow({ where: { id: brandId }, select: { currency: true } });
  const rows = input.map((r) => CostComponentInput.parse(r));
  const wrong = rows.find((r) => r.currency !== brand.currency);
  if (wrong) throw new CostError(`${wrong.sku}: costs must be in ${brand.currency}, the brand's currency (got ${wrong.currency}).`);

  return db().$transaction(async (tx) => {
    for (const r of rows) {
      const key = { brandId, sku: r.sku, kind: r.kind };
      await tx.costComponent.updateMany({ where: { ...key, effectiveFrom: { lt: r.effectiveFrom }, OR: [{ effectiveTo: null }, { effectiveTo: { gt: r.effectiveFrom } }] }, data: { effectiveTo: r.effectiveFrom } });
      const next = await tx.costComponent.findFirst({ where: { ...key, effectiveFrom: { gt: r.effectiveFrom } }, orderBy: { effectiveFrom: "asc" }, select: { effectiveFrom: true } });
      const data = { amountMinor: r.amountMinor, currency: r.currency, effectiveTo: next?.effectiveFrom ?? null, confidence: r.confidence, note: r.note, source: meta.source, createdBy: meta.createdBy };
      await tx.costComponent.upsert({ where: { brandId_sku_kind_effectiveFrom: { ...key, effectiveFrom: r.effectiveFrom } }, create: { ...key, effectiveFrom: r.effectiveFrom, ...data }, update: data });
    }
    return { saved: rows.length };
  });
}

/** Per variant: the store's cost, today's landed cost and which components make it up. For the Costs screen. */
export async function costOverview(brandId: string, at = new Date()) {
  const [variants, book] = await Promise.all([
    db().variant.findMany({ where: { brandId, product: { status: { not: "archived" } } }, select: { id: true, sku: true, title: true, priceMinor: true, costMinor: true, product: { select: { title: true } } }, orderBy: [{ product: { title: "asc" } }, { sku: "asc" }] }),
    loadCostBook(brandId),
  ]);
  const rows = variants.map((v) => {
    const entries = (v.sku && book.get(v.sku)) || [];
    return {
      variantId: v.id,
      sku: v.sku,
      name: v.title && v.title !== "Default Title" ? `${v.product.title} — ${v.title}` : v.product.title,
      priceMinor: v.priceMinor,
      storeCostMinor: v.costMinor,
      active: activeComponents(entries, at),
      landed: landedUnitCost(entries, at, v.costMinor),
    };
  });
  const known = new Set(variants.map((v) => v.sku));
  const orphans = [...book.keys()].filter((s) => !known.has(s));
  return { rows, missing: rows.filter((r) => r.landed.unitCostMinor == null).length, orphanSkus: orphans };
}
