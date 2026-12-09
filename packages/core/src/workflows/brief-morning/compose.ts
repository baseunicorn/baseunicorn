/**
 * W01 morning brief: a deterministic template over yesterday's W10 snapshot, plus one "do this today" line.
 * The model only writes that one line, and it is kept only if every number in it is already in the brief;
 * otherwise `fallbackToday` (deterministic) is used. So the brief can never carry a number the snapshot doesn't have.
 */
import { z } from "zod";
import { fromMinor } from "../../money";
import type { DataStatus } from "../../provenance";

const Status = z.enum(["verified", "estimated", "stale", "missing", "conflict"]);

/** Everything the brief may say. Built from the snapshot by code; numbers here are the only numbers allowed. */
export const BriefFacts = z.object({
  /** The day the numbers are for (YYYY-MM-DD, brand-local). */
  day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  currency: z.string().length(3),
  hasSnapshot: z.boolean(),
  orders: z.number().int().nullable(),
  revenueMinor: z.number().int().nullable(),
  cm2Minor: z.number().int().nullable(),
  adSpendMinor: z.number().int().nullable(),
  rtoPct: z.number().nullable(),
  status: z.object({ orders: Status, revenue: Status, cm2: Status, ad_spend: Status }),
  belowFloor: z.array(z.object({ sku: z.string(), channel: z.string(), cm2Minor: z.number().int() })).max(2),
  lowStock: z.array(z.object({ name: z.string(), daysCover: z.number().nullable() })).max(3),
  pendingApprovals: z.number().int().nonnegative(),
});
export type BriefFacts = z.infer<typeof BriefFacts>;

type SnapshotData = {
  currency?: string;
  orders?: number;
  revenue?: number;
  cm2?: number;
  ad_spend?: number;
  rto_pct?: number | null;
  breakdown?: { rows?: { sku: string; channel: string; cm2Minor: number; revenueMinor: number; belowFloor: boolean }[] };
};

/**
 * Facts from a stored KpiSnapshot.data. `status` comes from the caller (provenance `currentStatus` at read time),
 * so a snapshot that went stale overnight says so.
 */
export function briefFacts(
  day: string,
  currency: string,
  snap: SnapshotData | null,
  extra: { status: BriefFacts["status"]; lowStock: BriefFacts["lowStock"]; pendingApprovals: number },
): BriefFacts {
  const rows = snap?.breakdown?.rows ?? [];
  return BriefFacts.parse({
    day,
    currency: snap?.currency ?? currency,
    hasSnapshot: Boolean(snap),
    orders: snap?.orders ?? null,
    revenueMinor: snap?.revenue ?? null,
    cm2Minor: snap?.cm2 ?? null,
    adSpendMinor: snap?.ad_spend ?? null,
    rtoPct: snap?.rto_pct ?? null,
    status: extra.status,
    belowFloor: rows
      .filter((r) => r.belowFloor)
      .sort((a, b) => a.cm2Minor - b.cm2Minor)
      .slice(0, 2)
      .map((r) => ({ sku: r.sku, channel: r.channel, cm2Minor: r.cm2Minor })),
    lowStock: extra.lowStock.slice(0, 3),
    pendingApprovals: extra.pendingApprovals,
  });
}

/** Whole currency units with local grouping, e.g. ₹23,400 or −₹111 (the brief is a glance, not a ledger). */
export function money(minor: number, currency: string) {
  const major = Math.round(fromMinor(minor, currency));
  const s = new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", { style: "currency", currency, maximumFractionDigits: 0, minimumFractionDigits: 0 }).format(Math.abs(major));
  return major < 0 ? `−${s}` : s;
}

const CHIP: Record<DataStatus, string> = { verified: "✓", estimated: "(est.)", stale: "(stale)", missing: "(missing)", conflict: "(conflict)" };
const chip = (s: DataStatus) => CHIP[s];

/** "9 Dec" for 2026-12-09. */
export const shortDate = (day: string) => {
  const [, m, d] = day.split("-").map(Number);
  return `${d} ${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][m - 1]}`;
};

const channelName = (c: string) => c.replace(/_/g, " ");

/** The deterministic part of the brief, one line per fact group. */
export function factLines(f: BriefFacts): string[] {
  if (!f.hasSnapshot) return [`No numbers for ${shortDate(f.day)} yet: your store hasn't synced. Open the dashboard to check the connection.`];
  const c = f.currency;
  const parts = [
    `${f.orders ?? 0} orders ${chip(f.status.orders)}`,
    f.revenueMinor != null ? `revenue ${money(f.revenueMinor, c)} ${chip(f.status.revenue)}` : null,
    f.cm2Minor != null ? `CM2 ${money(f.cm2Minor, c)} ${chip(f.status.cm2)}` : null,
    f.rtoPct != null ? `RTO ${f.rtoPct}%` : null,
    f.adSpendMinor ? `ad spend ${money(f.adSpendMinor, c)} ${chip(f.status.ad_spend)}` : null,
  ].filter(Boolean);
  const lines = [`${shortDate(f.day)}: ${parts.join(", ")}`];
  if (f.belowFloor.length) lines.push(`Below your margin floor: ${f.belowFloor.map((r) => `${r.sku} on ${channelName(r.channel)} (CM2 ${money(r.cm2Minor, c)})`).join("; ")}`);
  if (f.lowStock.length) lines.push(`Low stock: ${f.lowStock.map((s) => (s.daysCover != null ? `${s.name} (${s.daysCover} days left)` : s.name)).join(", ")}`);
  if (f.pendingApprovals) lines.push(`Waiting for you: ${f.pendingApprovals} approval${f.pendingApprovals === 1 ? "" : "s"}`);
  return lines;
}

/** Deterministic "today" line, used when the model's line is missing or breaks a rule. Uses only numbers from the facts. */
export function fallbackToday(f: BriefFacts): string {
  if (!f.hasSnapshot) return "Check your Shopify connection so tomorrow's brief has numbers.";
  if (f.pendingApprovals) return `Clear the ${f.pendingApprovals} approval${f.pendingApprovals === 1 ? "" : "s"} waiting for you.`;
  if (f.lowStock.length) return `Plan a reorder for ${f.lowStock[0].name}.`;
  if (f.belowFloor.length) return `Look at why ${f.belowFloor[0].sku} on ${channelName(f.belowFloor[0].channel)} is below your margin floor.`;
  if (f.status.cm2 !== "verified") return "Fill in your costs in Settings so CM2 stops being an estimate.";
  return "Nothing urgent. Check yesterday's best seller has stock for the week.";
}

/** Number tokens in a text, normalised: "₹23,400" → "23400", "12.5%" → "12.5". */
export const numbersIn = (text: string) => (text.match(/\d[\d,]*(?:\.\d+)?/g) ?? []).map((n) => n.replace(/,/g, ""));

/** The rule for the model's line: one short line, and no number that isn't already in the deterministic brief. */
export function acceptTodayLine(line: string | null | undefined, f: BriefFacts): string | null {
  const t = (line ?? "").replace(/^\s*(today|do this today)\s*[:\-–]\s*/i, "").trim();
  if (!t || t.length > 200 || /\r|\n/.test(t)) return null;
  const allowed = new Set(numbersIn(factLines(f).join(" ")));
  return numbersIn(t).every((n) => allowed.has(n)) ? t : null;
}

/** The full brief: fact lines + "Today: …". `summary` is what the bu_brief_daily template carries. */
export function renderBrief(f: BriefFacts, today: string) {
  const lines = [...factLines(f), `Today: ${today}`];
  return { lines, summary: lines.join("\n").slice(0, 900), date: shortDate(f.day) };
}

/** The prompt for the one model call (smart tier). The model sees only the facts and the deterministic lines. */
export function todayPrompt(f: BriefFacts) {
  return {
    system:
      "You write the single 'do this today' line of a D2C founder's morning brief. One sentence, under 160 characters, plain words, an action the founder can take today. " +
      "Use only the facts given. Do not add, round, combine or calculate any number; if you mention a number, copy it exactly from the brief lines. Reply with the sentence only.",
    user: `Brief lines:\n${factLines(f).join("\n")}\n\nData quality: CM2 is ${f.status.cm2}, revenue is ${f.status.revenue}, ad spend is ${f.status.ad_spend}.`,
  };
}
