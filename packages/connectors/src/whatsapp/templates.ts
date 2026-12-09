/**
 * The message templates we submit to Meta (LAUNCH_SPRINT §4.2). All are category UTILITY: never send Marketing
 * templates to founders. `body` is the exact text submitted; {{n}} are filled in order from `params`.
 * A template edit here must be resubmitted in WhatsApp Manager before it is used.
 */
import { z } from "zod";
import type { OutboundMessage } from "./client";

export const TemplateName = z.enum(["bu_brief_daily", "bu_alert", "bu_approval", "bu_weekly"]);
export type TemplateName = z.infer<typeof TemplateName>;

export const TemplateDef = z.object({
  name: TemplateName,
  category: z.literal("utility"),
  language: z.string(),
  body: z.string(),
  params: z.array(z.string()).min(1),
  buttons: z.array(z.string().max(20)).max(3),
});
export type TemplateDef = z.infer<typeof TemplateDef>;

const t = (x: z.input<typeof TemplateDef>) => TemplateDef.parse(x);

export const TEMPLATES: Record<TemplateName, TemplateDef> = {
  bu_brief_daily: t({
    name: "bu_brief_daily",
    category: "utility",
    language: "en",
    body: "Good morning. Your BaseUnicorn brief for {{1}}, {{2}}: {{3}}. Reply with a question any time.",
    params: ["brand", "date", "summary"],
    buttons: ["Open today", "Approvals"],
  }),
  bu_alert: t({
    name: "bu_alert",
    category: "utility",
    language: "en",
    body: "BaseUnicorn alert for {{1}}: {{2}}. Tap below to see the details.",
    params: ["brand", "alert"],
    buttons: ["See details", "Mute 24h"],
  }),
  bu_approval: t({
    name: "bu_approval",
    category: "utility",
    language: "en",
    body: "{{1}} needs your approval: {{2}}. Reason: {{3}}.",
    params: ["brand", "action", "reason"],
    buttons: ["Approve", "Reject", "Open"],
  }),
  bu_weekly: t({
    name: "bu_weekly",
    category: "utility",
    language: "en",
    body: "Your BaseUnicorn week for {{1}} ({{2}}): {{3}}. Open the review for the detail.",
    params: ["brand", "week", "summary"],
    buttons: ["Open review"],
  }),
};

/** Which template carries each proactive founder message kind (a workflow card's `tell.message`). */
export const KIND_TEMPLATE = { brief_daily: "bu_brief_daily", alert: "bu_alert", approval: "bu_approval", weekly: "bu_weekly" } as const satisfies Record<string, TemplateName>;

/** Meta rejects template params with newlines, tabs or 4+ spaces in a row; join lines with " · " instead. */
export const cleanParam = (s: string) =>
  s
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .join(" · ")
    .replace(/\s+/g, " ")
    .slice(0, 1024);

/** Builds a template send. Every named param must be present and non-empty; one payload per button. */
export function renderTemplate(name: TemplateName, params: Record<string, string>, buttonPayloads: string[]): Extract<OutboundMessage, { type: "template" }> {
  const def = TEMPLATES[name];
  const bodyParams = def.params.map((p) => {
    const v = cleanParam(params[p] ?? "");
    if (!v) throw new Error(`Template ${name} needs "${p}"`);
    return v;
  });
  if (buttonPayloads.length !== def.buttons.length) throw new Error(`Template ${name} has ${def.buttons.length} buttons, got ${buttonPayloads.length} payloads`);
  return { type: "template", name, language: def.language, bodyParams, buttonPayloads };
}
