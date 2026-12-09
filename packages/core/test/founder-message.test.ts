import { describe, expect, it } from "vitest";
import {
  DAILY_ALERT_CAP, DAILY_PROACTIVE_CAP, DEFAULT_QUIET_HOURS, FounderMessage, countAfterSend, decideDelivery, inQuietHours, quietHoursEnd, toNotice, type ChannelState,
} from "../src/founder-message";

// IST = UTC+5:30. 2026-12-28 10:00 IST = 04:30Z.
const ist = (hhmm: string, day = "2026-12-28") => new Date(`${day}T${hhmm}:00+05:30`);
const url = "https://app.baseunicorn.com/b/1";
const alert = FounderMessage.parse({ kind: "alert", brandId: "b1", brandName: "Cold Brew Co", alertKey: "payout_gap:1", alert: "₹12,840 short in Razorpay settlement 26 Dec", url });
const approval = FounderMessage.parse({ kind: "approval", brandId: "b1", brandName: "Cold Brew Co", approvalId: "a1", action: "Hold 4 COD orders (₹6,210)", reason: "pincode RTO 41%", url });
const brief = FounderMessage.parse({ kind: "brief_daily", brandId: "b1", brandName: "Cold Brew Co", date: "Mon 28 Dec", summary: "Orders 142 · CM2 ₹38.4k", url });
const reply = FounderMessage.parse({ kind: "reply", text: "Sales yesterday: ₹41,200 across 142 orders." });

const channel = (over: Partial<ChannelState> = {}): ChannelState => ({
  phoneE164: "+919800000001", optedInAt: ist("09:00", "2026-12-20"), verifiedAt: ist("09:00", "2026-12-20"), mutedUntil: null,
  quietHours: DEFAULT_QUIET_HOURS, capDay: null, proactiveCount: 0, alertCount: 0, ...over,
});

describe("opt-in", () => {
  it("never sends to a missing, un-opted-in or unverified number", () => {
    for (const c of [null, undefined, channel({ optedInAt: null }), channel({ verifiedAt: null }), channel({ phoneE164: null })])
      for (const m of [alert, brief, reply]) expect(decideDelivery(m, c, ist("10:00"))).toEqual({ action: "refuse", reason: "not_opted_in" });
  });
  it("sends to an opted-in founder", () => expect(decideDelivery(alert, channel(), ist("10:00"))).toEqual({ action: "send" }));
});

describe("quiet hours 22:00–07:30 IST", () => {
  it("covers the window across midnight, edges included/excluded correctly", () => {
    expect(inQuietHours(ist("21:59"), DEFAULT_QUIET_HOURS)).toBe(false);
    expect(inQuietHours(ist("22:00"), DEFAULT_QUIET_HOURS)).toBe(true);
    expect(inQuietHours(ist("03:00"), DEFAULT_QUIET_HOURS)).toBe(true);
    expect(inQuietHours(ist("07:29"), DEFAULT_QUIET_HOURS)).toBe(true);
    expect(inQuietHours(ist("07:30"), DEFAULT_QUIET_HOURS)).toBe(false);
  });
  it("alerts and approvals roll up; the brief waits for 07:30; replies still go", () => {
    expect(decideDelivery(alert, channel(), ist("23:15"))).toEqual({ action: "roll_up", reason: "quiet_hours" });
    expect(decideDelivery(approval, channel(), ist("06:00"))).toEqual({ action: "roll_up", reason: "quiet_hours" });
    expect(decideDelivery(brief, channel(), ist("06:00"))).toEqual({ action: "defer", until: ist("07:30"), reason: "quiet_hours" });
    expect(decideDelivery(reply, channel(), ist("23:15"))).toEqual({ action: "send" });
  });
  it("finds the end across midnight", () => expect(quietHoursEnd(ist("23:00", "2026-12-27"), DEFAULT_QUIET_HOURS)).toEqual(ist("07:30", "2026-12-28")));
});

describe("daily cap: 6 proactive, of which 4 alerts/approvals", () => {
  it("rolls the 5th alert into the next brief but still lets the brief and weekly go", () => {
    let c = channel();
    const now = ist("10:00");
    for (let i = 0; i < DAILY_ALERT_CAP; i++) {
      expect(decideDelivery(alert, c, now)).toEqual({ action: "send" });
      c = { ...c, ...countAfterSend(c, alert, now) };
    }
    expect(decideDelivery(alert, c, now)).toEqual({ action: "roll_up", reason: "cap" });
    expect(decideDelivery(approval, c, now)).toEqual({ action: "roll_up", reason: "cap" });
    expect(decideDelivery(brief, c, now)).toEqual({ action: "send" });
  });
  it("refuses everything proactive at 6, but replies still go", () => {
    const c = channel({ capDay: "2026-12-28", proactiveCount: DAILY_PROACTIVE_CAP, alertCount: 2 });
    expect(decideDelivery(brief, c, ist("10:00"))).toEqual({ action: "refuse", reason: "cap" });
    expect(decideDelivery(alert, c, ist("10:00"))).toEqual({ action: "roll_up", reason: "cap" });
    expect(decideDelivery(reply, c, ist("10:00"))).toEqual({ action: "send" });
  });
  it("resets on the founder's next local day, not UTC's", () => {
    const c = channel({ capDay: "2026-12-28", proactiveCount: 6, alertCount: 4 });
    // 08:00 IST on the 29th is still the 28th in UTC.
    expect(decideDelivery(alert, c, ist("08:00", "2026-12-29"))).toEqual({ action: "send" });
    expect(countAfterSend(c, alert, ist("08:00", "2026-12-29"))).toEqual({ capDay: "2026-12-29", proactiveCount: 1, alertCount: 1 });
  });
  it("replies don't count", () => expect(countAfterSend(channel(), reply, ist("10:00"))).toMatchObject({ proactiveCount: 0, alertCount: 0 }));
});

describe("mute 24h", () => {
  it("rolls alerts up while muted; approvals and the brief still go; ends on time", () => {
    const c = channel({ mutedUntil: ist("12:00") });
    expect(decideDelivery(alert, c, ist("11:59"))).toEqual({ action: "roll_up", reason: "muted" });
    expect(decideDelivery(approval, c, ist("11:59"))).toEqual({ action: "send" });
    expect(decideDelivery(brief, c, ist("11:59"))).toEqual({ action: "send" });
    expect(decideDelivery(alert, c, ist("12:00"))).toEqual({ action: "send" });
  });
});

describe("FounderMessage", () => {
  it("rejects missing fields and renders an email notice", () => {
    expect(FounderMessage.safeParse({ kind: "alert", brandId: "b1", brandName: "X", alert: "y", url }).success).toBe(false);
    expect(toNotice(approval)).toEqual({ title: "Cold Brew Co: needs your approval", body: "Hold 4 COD orders (₹6,210)\nReason: pincode RTO 41%", url });
  });
});
