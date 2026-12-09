/**
 * WhatsApp Q&A (LAUNCH_SPRINT §4.2): a founder's free-text question → one intent from a fixed list → a
 * deterministic query → a templated answer that carries each number's status (verified / estimated / stale /
 * missing / conflict) and a dashboard link. The model only *classifies* (fast tier); numbers are never written by a
 * model here. Open questions go to the engine's smart-tier fallback, whose answer must pass `inventedNumbers`.
 *
 * Answers read through `QaData`, a small interface: today it is backed by core/ops (engine `opsQaData`); W10's
 * snapshots (S3) can back it later without touching the templates. Bodies carry order numbers and amounts only.
 */
import { z } from "zod";
import { formatMoney } from "./money";
import type { DataStatus } from "./provenance";

export const QaIntent = z.enum(["sales", "orders", "stock", "cash", "rto", "approvals", "pause", "help", "other"]);
export type QaIntent = z.infer<typeof QaIntent>;
export const QaPeriod = z.enum(["today", "yesterday", "last_7_days", "last_30_days", "this_month"]);
export type QaPeriod = z.infer<typeof QaPeriod>;

export const QaQuery = z.object({
  intent: QaIntent,
  period: QaPeriod.nullish(),
  /** Product words for stock ("cold brew 250ml"). */
  sku: z.string().max(80).nullish(),
  /** Order number for a single-order lookup ("1041"). */
  orderNumber: z.string().regex(/^[A-Za-z0-9-]{1,30}$/).nullish(),
  /** "RESUME" — writes are only resumed from the app (pause is one tap, resume needs a sign-in). */
  resume: z.boolean().optional(),
});
export type QaQuery = z.infer<typeof QaQuery>;

export const PERIOD_LABEL: Record<QaPeriod, string> = { today: "today", yesterday: "yesterday", last_7_days: "the last 7 days", last_30_days: "the last 30 days", this_month: "this month" };
const DEFAULT_PERIOD: Partial<Record<QaIntent, QaPeriod>> = { sales: "today", orders: "today", cash: "last_7_days", rto: "last_30_days" };
export const periodOf = (q: QaQuery): QaPeriod => q.period ?? DEFAULT_PERIOD[q.intent] ?? "today";

// ── what the answers read

export type SalesData = { orders: number; revenueMinor: number; cm2Minor: number; revenueStatus: DataStatus; cm2Status: DataStatus };
export type OrdersData = { total: number; cod: number; prepaid: number; cancelled: number; status: DataStatus };
export type OrderData = { number: string; status: string; totalMinor: number; paymentMethod: string | null; fulfillmentStatus: string | null; rto: boolean };
export type StockRow = { sku: string | null; name: string; available: number; daysOfCover: number | null; low: boolean };
export type StockData = { status: DataStatus; lowCoverDays: number; rows: StockRow[] };
export type CashData = { status: DataStatus; payouts: number; settledMinor: number; gapMinor: number; shortPayouts: number };
export type RtoData = { status: DataStatus; rtoPct: number | null; rtoOrders: number; orders: number };
export type ApprovalsData = { rows: { summary: string; amountMinor: number | null }[] };

export interface QaData {
  brandName: string;
  currency: string;
  sales(p: QaPeriod): Promise<SalesData>;
  orders(p: QaPeriod): Promise<OrdersData>;
  order(number: string): Promise<OrderData | null>;
  /** Rows matching the product words, or the low-cover rows when none are given. */
  stock(sku?: string | null): Promise<StockData>;
  cash(p: QaPeriod): Promise<CashData>;
  rto(p: QaPeriod): Promise<RtoData>;
  approvals(): Promise<ApprovalsData>;
}

// ── classification

const PERIOD_RULES: [RegExp, QaPeriod][] = [
  [/\byesterday\b|\byday\b|\blast night\b/i, "yesterday"],
  [/\btoday\b|\bso far\b|\bnow\b/i, "today"],
  [/\b(this|last|past) week\b|\b7 ?days?\b|\bweekly\b/i, "last_7_days"],
  [/\b30 ?days?\b|\blast month\b/i, "last_30_days"],
  [/\b(this|the) month\b|\bmtd\b/i, "this_month"],
];
const findPeriod = (t: string) => PERIOD_RULES.find(([re]) => re.test(t))?.[1] ?? null;

/** Product words after "of"/"for"/"stock", e.g. "stock of cold brew 250ml" → "cold brew 250ml". */
function skuWords(t: string): string | null {
  const m = /\b(?:stock|inventory|units)\b(?:\s+(?:of|for|left of|left for|on))?\s+(.+)$/i.exec(t) ?? /\b(?:of|for)\s+(.+?)\s+(?:left|in stock|stock)\b/i.exec(t);
  const w = m?.[1]?.replace(/[?.!]+$/, "").replace(/\b(left|do we have|in stock|please|today|now)\b/gi, "").trim();
  return w && !/^(low|all|levels?|status|position)$/i.test(w) ? w.slice(0, 80) : null;
}

/** Deterministic classifier: exact commands first, then keywords. The fallback when the fast model is unavailable. */
export function ruleClassify(text: string): QaQuery {
  const t = text.trim();
  if (/^(pause|pause all|pause writes|pause all writes)[.!]?$/i.test(t)) return { intent: "pause" };
  if (/^(resume|resume writes|unpause)[.!]?$/i.test(t)) return { intent: "pause", resume: true };
  if (/^(help|hi|hello|hey|menu|\?|what can you do\??)$/i.test(t)) return { intent: "help" };
  const period = findPeriod(t);
  const order = /\border\s*(?:no\.?|number)?\s*#?\s*([A-Za-z]*-?\d{3,})\b|#(\d{3,})\b/i.exec(t);
  if (order) return { intent: "orders", orderNumber: order[1] ?? order[2] };
  if (/\bapprov|\bpending\b|\bwaiting (for|on) me\b|\bdecisions?\b/i.test(t)) return { intent: "approvals" };
  if (/\brto\b|return(ed)? to origin|\breturns?\b|\bundelivered\b/i.test(t)) return { intent: "rto", period };
  if (/\bcash\b|\bpayouts?\b|\bsettle(d|ment)?s?\b|\bremit|\brazorpay\b|\bstuck\b|\bshort\b/i.test(t)) return { intent: "cash", period };
  if (/\bstock\b|\binventory\b|\bdays? of cover\b|\bout of stock\b|\bunits left\b|\breorder\b|\brunning (low|out)\b/i.test(t)) return { intent: "stock", sku: skuWords(t) };
  if (/\bsales\b|\brevenue\b|\bsold\b|\bgmv\b|\bmargin\b|\bcm[123]\b|\bprofit\b|\bearn|\bmade\b|\bturnover\b/i.test(t)) return { intent: "sales", period };
  if (/\borders?\b|\bcod\b|\bprepaid\b|\bcancel/i.test(t)) return { intent: "orders", period };
  return { intent: "other", period };
}

export const CLASSIFY_SYSTEM = `You route a consumer-brand founder's WhatsApp message to one intent. Reply with JSON only:
{"intent": one of "sales","orders","stock","cash","rto","approvals","pause","help","other",
 "period": one of "today","yesterday","last_7_days","last_30_days","this_month" or null,
 "sku": product words for a stock question or null, "orderNumber": digits of one order or null}
sales = revenue, margin, CM1-3, profit. orders = order counts, COD/prepaid, one order's status. stock = inventory, days of cover.
cash = payouts, settlements, COD remittance, money stuck. rto = returns to origin. approvals = what waits for the founder.
pause = the founder asks to stop all writes (only an explicit pause request). help = greetings or "what can you do".
other = anything needing judgement or several numbers together (e.g. "why did margin drop"). Never answer the question.`;

/** Reads the fast model's reply; anything malformed falls back to the rules (never to a guess). */
export function parseClassification(reply: string, text: string): QaQuery {
  const json = /\{[\s\S]*\}/.exec(reply)?.[0];
  try {
    const q = QaQuery.safeParse(json ? JSON.parse(json) : null);
    if (!q.success) return ruleClassify(text);
    // The pause switch is only tripped by the exact command, never by a model's reading of a sentence.
    const rule = ruleClassify(text);
    if (q.data.intent === "pause" || rule.intent === "pause") return rule.intent === "pause" ? rule : { ...q.data, intent: "other" };
    return q.data;
  } catch {
    return ruleClassify(text);
  }
}

// ── answers

export type QaLinks = { today: string; approvals: string; stock: string; money: string; orders: string; settings: string };
export type QaAnswer = { text: string; /** Every value the text may quote; the eval and the fallback guard check against it. */ sources: unknown[] };

const n = (x: number) => x.toLocaleString("en-IN");
const chip = (s: DataStatus) => `(${s})`;

export const HELP_TEXT = [
  "Ask me things like:",
  "• sales yesterday",
  "• orders today",
  "• stock of cold brew",
  "• cash stuck in payouts this week",
  "• RTO last 30 days",
  "• approvals",
  "Send PAUSE to stop all writes to your store and tools.",
].join("\n");

/** The templated answer for a classified question. Only numbers from `QaData` appear in the text. */
export async function answerQuery(q: QaQuery, data: QaData, links: QaLinks): Promise<QaAnswer> {
  const cur = data.currency;
  const money = (m: number) => formatMoney(m, cur);
  const p = periodOf(q);
  const when = PERIOD_LABEL[p];
  const head = `${data.brandName} · ${when}`;
  switch (q.intent) {
    case "sales": {
      const s = await data.sales(p);
      return { text: `${head}: ${n(s.orders)} orders · revenue ${money(s.revenueMinor)} ${chip(s.revenueStatus)} · CM2 ${money(s.cm2Minor)} ${chip(s.cm2Status)}.\nOpen in dashboard: ${links.today}`, sources: [s, when] };
    }
    case "orders": {
      if (q.orderNumber) {
        const o = await data.order(q.orderNumber);
        if (!o) return { text: `I couldn't find order ${q.orderNumber}.\nOpen in dashboard: ${links.orders}`, sources: [q.orderNumber] };
        const pay = o.paymentMethod ? o.paymentMethod.toUpperCase() : "payment unknown";
        return { text: `Order ${o.number}: ${o.status}, ${money(o.totalMinor)}, ${pay}, fulfilment ${o.fulfillmentStatus ?? "unknown"}${o.rto ? ", returned to origin" : ""}.\nOpen in dashboard: ${links.orders}`, sources: [o] };
      }
      const o = await data.orders(p);
      return { text: `${head}: ${n(o.total)} orders (${n(o.cod)} COD, ${n(o.prepaid)} prepaid), ${n(o.cancelled)} cancelled ${chip(o.status)}.\nOpen in dashboard: ${links.orders}`, sources: [o, when] };
    }
    case "stock": {
      const s = await data.stock(q.sku);
      const line = (r: StockRow) => `• ${r.name}: ${n(r.available)} units, ${r.daysOfCover == null ? "no recent sales" : `about ${r.daysOfCover} days of cover`}`;
      if (q.sku && !s.rows.length) return { text: `I couldn't find a product matching "${q.sku}".\nOpen in dashboard: ${links.stock}`, sources: [q.sku] };
      if (q.sku) return { text: `${data.brandName} stock ${chip(s.status)}:\n${s.rows.slice(0, 5).map(line).join("\n")}\nOpen in dashboard: ${links.stock}`, sources: [s, q.sku] };
      const low = s.rows.filter((r) => r.low);
      if (!low.length) return { text: `${data.brandName}: no product is under ${s.lowCoverDays} days of cover ${chip(s.status)}.\nOpen in dashboard: ${links.stock}`, sources: [s] };
      return { text: `${data.brandName}: ${n(low.length)} under ${s.lowCoverDays} days of cover ${chip(s.status)}:\n${low.slice(0, 5).map(line).join("\n")}\nOpen in dashboard: ${links.stock}`, sources: [s, low.length] };
    }
    case "cash": {
      const c = await data.cash(p);
      if (!c.payouts) return { text: `${head}: no payouts recorded ${chip(c.status)}. Connect Razorpay to see settlements.\nOpen in dashboard: ${links.money}`, sources: [c, when] };
      const gap = c.gapMinor > 0 ? ` Short by ${money(c.gapMinor)} across ${n(c.shortPayouts)} payouts.` : " No payout came in short.";
      return { text: `${head}: ${n(c.payouts)} payouts settled, ${money(c.settledMinor)} ${chip(c.status)}.${gap}\nOpen in dashboard: ${links.money}`, sources: [c, when] };
    }
    case "rto": {
      const r = await data.rto(p);
      if (r.rtoPct == null) return { text: `${head}: no shipments yet to measure RTO ${chip(r.status)}.\nOpen in dashboard: ${links.orders}`, sources: [r, when] };
      return { text: `${head}: RTO ${r.rtoPct}% (${n(r.rtoOrders)} of ${n(r.orders)} orders) ${chip(r.status)}.\nOpen in dashboard: ${links.orders}`, sources: [r, when] };
    }
    case "approvals": {
      const a = await data.approvals();
      if (!a.rows.length) return { text: `Nothing is waiting for you at ${data.brandName}.`, sources: [] };
      const rows = a.rows.slice(0, 5).map((r, i) => `${i + 1}. ${r.summary}${r.amountMinor != null ? ` (${money(r.amountMinor)})` : ""}`);
      const more = a.rows.length > 5 ? `\n…and ${a.rows.length - 5} more.` : "";
      return { text: `${n(a.rows.length)} waiting for you at ${data.brandName}:\n${rows.join("\n")}${more}\nDecide with the buttons on each approval message, or here: ${links.approvals}`, sources: [a, a.rows.length, a.rows.length - 5, a.rows.map((_, i) => i + 1)] };
    }
    case "help":
      return { text: HELP_TEXT, sources: [HELP_TEXT] };
    case "pause":
    case "other":
      return { text: `Open in dashboard: ${links.today}`, sources: [] };
  }
}

// ── invented-number guard

const URL_RE = /https?:\/\/\S+/g;
/** Names, not quantities: CM1–CM3 never carry a figure. */
const LABEL_RE = /\bCM[123]\b/gi;
/** Numbers as written in text ("₹41,200.50" → 41200.5, "9.1%" → 9.1). URLs and metric names are ignored. */
export function numbersIn(text: string): number[] {
  return (text.replace(URL_RE, " ").replace(LABEL_RE, " ").match(/\d[\d,]*(?:\.\d+)?/g) ?? []).map((s) => Number(s.replace(/,/g, ""))).filter((x) => Number.isFinite(x));
}

/** Every number a reply may quote from these sources: raw values, money in major units (keys ending "Minor"), and numbers inside strings. */
export function allowedNumbers(sources: unknown[], currency: string): Set<number> {
  const out = new Set<number>();
  const walk = (v: unknown, key = "") => {
    if (typeof v === "number") {
      out.add(v);
      if (/minor$/i.test(key)) for (const x of numbersIn(formatMoney(v, currency))) out.add(x);
    } else if (typeof v === "string") for (const x of numbersIn(v)) out.add(x);
    else if (Array.isArray(v)) v.forEach((x) => walk(x, key));
    else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) walk(x, k);
  };
  sources.forEach((s) => walk(s));
  return out;
}

/** Numbers in `text` that appear in none of the sources (nor in the founder's own question). Empty = nothing invented. */
export function inventedNumbers(text: string, sources: unknown[], currency: string, question = ""): number[] {
  const ok = allowedNumbers([...sources, question], currency);
  return numbersIn(text).filter((x) => !ok.has(x));
}
