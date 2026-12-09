/**
 * The WhatsApp transport for core's `sendFounderMessage`: renders a FounderMessage into one of our templates
 * (proactive) or free text (a reply inside the 24 h window). Button payloads here are plain ids; S4 swaps the
 * approval ones for signed, single-use, expiring tokens bound to the approver's phone.
 */
import type { FounderMessage } from "@baseunicorn/core/founder-message";
import type { FounderTransport } from "@baseunicorn/core/notify";
import type { OutboundMessage, WhatsAppClient } from "./client";
import { renderTemplate } from "./templates";

export function toWhatsApp(m: FounderMessage): OutboundMessage {
  switch (m.kind) {
    case "brief_daily":
      return renderTemplate("bu_brief_daily", { brand: m.brandName, date: m.date, summary: m.summary }, ["open:today", "open:approvals"]);
    case "alert":
      return renderTemplate("bu_alert", { brand: m.brandName, alert: m.alert }, [`alert:${m.alertKey}`, "mute24h"]);
    case "approval":
      return renderTemplate("bu_approval", { brand: m.brandName, action: m.action, reason: m.reason }, [`approve:${m.approvalId}`, `reject:${m.approvalId}`, `open:approval:${m.approvalId}`]);
    case "weekly":
      return renderTemplate("bu_weekly", { brand: m.brandName, week: m.week, summary: m.summary }, ["open:weekly"]);
    case "reply":
      return { type: "text", body: m.url ? `${m.text}\n\n${m.url}` : m.text };
  }
}

export const founderWhatsAppTransport = (client: WhatsAppClient): FounderTransport => (to, m) => client.send(to, toWhatsApp(m));
