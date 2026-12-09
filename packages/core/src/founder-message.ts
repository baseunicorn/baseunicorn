/**
 * Founder messages, channel-agnostic (LAUNCH_SPRINT §4). A workflow builds a `FounderMessage`; the transport
 * (WhatsApp first, email fallback, later Slack) renders it. `decideDelivery` is the one place the channel's
 * safety rules live: opted-in numbers only, quiet hours, the daily cap with roll-up, and mute.
 * Message bodies carry order numbers and amounts only — never customer names, phones or addresses.
 */
import { z } from "zod";
import { localDay } from "./ops/time";

const Text = z.string().trim().min(1).max(900);
const Url = z.string().url();

export const FounderMessage = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("brief_daily"), brandId: z.string(), brandName: Text, date: Text, summary: Text, url: Url }),
  z.object({ kind: z.literal("alert"), brandId: z.string(), brandName: Text, alertKey: z.string(), alert: Text, url: Url }),
  /**
   * `tokens` are the signed, phone-bound Approve/Reject button payloads (core/approval-token.ts). `sendToFounder`
   * fills them from the recipient's channel row; the WhatsApp transport refuses an approval without them.
   */
  z.object({
    kind: z.literal("approval"), brandId: z.string(), brandName: Text, approvalId: z.string(), action: Text, reason: Text, url: Url,
    tokens: z.object({ approve: z.string().max(128), reject: z.string().max(128) }).optional(),
  }),
  z.object({ kind: z.literal("weekly"), brandId: z.string(), brandName: Text, week: Text, summary: Text, url: Url }),
  /** An answer to something the founder just sent us (inside WhatsApp's 24 h service window): not proactive. */
  z.object({ kind: z.literal("reply"), brandId: z.string().optional(), text: z.string().trim().min(1).max(4000), url: Url.optional() }),
]);
export type FounderMessage = z.infer<typeof FounderMessage>;
export type FounderMessageKind = FounderMessage["kind"];

export const PROACTIVE_KINDS = ["brief_daily", "alert", "approval", "weekly"] as const satisfies FounderMessageKind[];
export const isProactive = (m: FounderMessage) => m.kind !== "reply";

/** Brief + 4 alerts/approvals + weekly (§4.3). */
export const DAILY_PROACTIVE_CAP = 6;
export const DAILY_ALERT_CAP = 4;
export const MUTE_MS = 24 * 3600_000;

const HHMM = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
export const QuietHours = z.object({ start: HHMM, end: HHMM, timezone: z.string() });
export type QuietHours = z.infer<typeof QuietHours>;
export const DEFAULT_QUIET_HOURS: QuietHours = { start: "22:00", end: "07:30", timezone: "Asia/Kolkata" };

/** What `decideDelivery` needs to know about a founder's channel. Mirrors the FounderChannel row. */
export const ChannelState = z.object({
  phoneE164: z.string().nullable(),
  optedInAt: z.date().nullable(),
  verifiedAt: z.date().nullable(),
  mutedUntil: z.date().nullable(),
  quietHours: QuietHours,
  /** Local day ("YYYY-MM-DD" in quietHours.timezone) the counters below belong to. */
  capDay: z.string().nullable(),
  proactiveCount: z.number().int().min(0),
  alertCount: z.number().int().min(0),
});
export type ChannelState = z.infer<typeof ChannelState>;

export type Delivery =
  | { action: "send" }
  /** Scheduled messages (brief, weekly) wait for quiet hours to end. */
  | { action: "defer"; until: Date; reason: "quiet_hours" }
  /** Alerts and approvals don't go now; the next brief counts them ("3 approvals waiting"). */
  | { action: "roll_up"; reason: "quiet_hours" | "cap" | "muted" }
  /** Not on this channel at all; the caller may use the fallback (email). */
  | { action: "refuse"; reason: "not_opted_in" | "cap" };

const mins = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3));

function localMinutes(at: Date, timezone: string) {
  const p = new Intl.DateTimeFormat("en-US", { timeZone: timezone, hourCycle: "h23", hour: "numeric", minute: "numeric" }).formatToParts(at);
  const g = (t: string) => Number(p.find((x) => x.type === t)?.value);
  return g("hour") * 60 + g("minute");
}

/** True when `at` falls in [start, end) local time; handles windows that cross midnight (22:00–07:30). */
export function inQuietHours(at: Date, q: QuietHours) {
  const m = localMinutes(at, q.timezone);
  const s = mins(q.start);
  const e = mins(q.end);
  if (s === e) return false;
  return s < e ? m >= s && m < e : m >= s || m < e;
}

/** The instant quiet hours end, for a time inside them. Minute precision is enough. */
export function quietHoursEnd(at: Date, q: QuietHours) {
  const left = (mins(q.end) - localMinutes(at, q.timezone) + 1440) % 1440;
  return new Date(Math.floor(at.getTime() / 60_000) * 60_000 + left * 60_000);
}

/** Today's counters, reset when the founder's local day changed since they were written. */
export function countsToday(c: Pick<ChannelState, "capDay" | "proactiveCount" | "alertCount" | "quietHours">, now: Date) {
  const day = localDay(now, c.quietHours.timezone);
  return c.capDay === day ? { day, proactive: c.proactiveCount, alerts: c.alertCount } : { day, proactive: 0, alerts: 0 };
}

export const isOptedIn = (c: Pick<ChannelState, "phoneE164" | "optedInAt" | "verifiedAt"> | null | undefined): c is ChannelState =>
  !!c && !!c.phoneE164 && !!c.optedInAt && !!c.verifiedAt;

/** The channel's rules, in order: opted in → replies always go → mute → quiet hours → caps. Pure; tested. */
export function decideDelivery(m: FounderMessage, c: ChannelState | null | undefined, now: Date): Delivery {
  if (!isOptedIn(c)) return { action: "refuse", reason: "not_opted_in" };
  if (!isProactive(m)) return { action: "send" };
  const interrupting = m.kind === "alert" || m.kind === "approval";
  if (m.kind === "alert" && c.mutedUntil && c.mutedUntil > now) return { action: "roll_up", reason: "muted" };
  if (inQuietHours(now, c.quietHours)) return interrupting ? { action: "roll_up", reason: "quiet_hours" } : { action: "defer", until: quietHoursEnd(now, c.quietHours), reason: "quiet_hours" };
  const today = countsToday(c, now);
  if (today.proactive >= DAILY_PROACTIVE_CAP) return interrupting ? { action: "roll_up", reason: "cap" } : { action: "refuse", reason: "cap" };
  if (interrupting && today.alerts >= DAILY_ALERT_CAP) return { action: "roll_up", reason: "cap" };
  return { action: "send" };
}

/** Counters after a proactive send went out (write these back to the channel row). */
export function countAfterSend(c: ChannelState, m: FounderMessage, now: Date) {
  const t = countsToday(c, now);
  if (!isProactive(m)) return { capDay: t.day, proactiveCount: t.proactive, alertCount: t.alerts };
  return { capDay: t.day, proactiveCount: t.proactive + 1, alertCount: t.alerts + (m.kind === "alert" || m.kind === "approval" ? 1 : 0) };
}

/** Email/OS rendering of any founder message (the fallback transport). */
export function toNotice(m: FounderMessage): { title: string; body: string; url?: string } {
  switch (m.kind) {
    case "brief_daily":
      return { title: `${m.brandName} · ${m.date}`, body: m.summary, url: m.url };
    case "alert":
      return { title: `${m.brandName}: alert`, body: m.alert, url: m.url };
    case "approval":
      return { title: `${m.brandName}: needs your approval`, body: `${m.action}\nReason: ${m.reason}`, url: m.url };
    case "weekly":
      return { title: `${m.brandName} · week of ${m.week}`, body: m.summary, url: m.url };
    case "reply":
      return { title: "BaseUnicorn", body: m.text, url: m.url };
  }
}
