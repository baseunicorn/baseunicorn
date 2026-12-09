/**
 * What an opted-in founder sends us on WhatsApp, after the inbox verified and stored it (LAUNCH_SPRINT §4.2–4.3):
 *  - Approve/Reject buttons carry signed tokens bound to the phone (core/approval-token.ts). Only owners/admins of the
 *    approval's workspace decide, and only from the phone the token was signed for. A replayed token finds the
 *    Approval already decided and is refused. Above the brand's WhatsApp limit, Approve only returns the web link.
 *  - "Open …" and alert buttons answer with a deep link.
 *  - Free text goes to Q&A (founder-qa.ts); PAUSE trips the write switch for the workspace's brands.
 * Every decision made here is written to the brand's decision log (`Decision`); every inbound message is already a
 * WebhookReceipt whose outcome says what we did with it.
 */
import { isApprovalToken, needsWebConfirm, verifyApprovalToken, waApproveLimitMinor } from "@baseunicorn/core/approval-token";
import { db } from "@baseunicorn/core/db";
import { formatMoney } from "@baseunicorn/core/money";
import { ruleClassify } from "@baseunicorn/core/founder-qa";
import { setWritesPaused } from "./actions";
import { answerQuestion, type QaDeps } from "./founder-qa";
import { decideApproval } from "./loop";
import { enqueue as queueEnqueue, type EnqueueInput } from "./queue";

export type InboundDeps = { now?: Date; enqueue?: (j: EnqueueInput) => Promise<unknown>; siteUrl?: string; qa?: QaDeps };
export type InboundResult = { outcome: string; reply: string | null; brandId?: string };

export const siteUrl = (s?: string) => (s ?? process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
export const approvalUrl = (site: string, brandId: string, approvalId: string) => `${site}/app/brand/${brandId}/approvals/${approvalId}`;

/** The founder's channel with role and the workspace's brands (oldest first): what every inbound handler needs. */
export async function loadSender(channelId: string) {
  const ch = await db().founderChannel.findUniqueOrThrow({
    where: { id: channelId },
    include: { member: { select: { role: true, user: { select: { email: true } } } }, workspace: { select: { brands: { select: { id: true, name: true }, orderBy: { createdAt: "asc" } } } } },
  });
  return { id: ch.id, workspaceId: ch.workspaceId, memberId: ch.memberId, phoneE164: ch.phoneE164, role: ch.member.role, email: ch.member.user.email, brands: ch.workspace.brands };
}
export type Sender = Awaited<ReturnType<typeof loadSender>>;
export const canDecide = (s: Pick<Sender, "role">) => s.role === "owner" || s.role === "admin";

/** One row in the brand's decision log for something the founder did on WhatsApp. */
export async function logDecision(brandId: string, s: Pick<Sender, "email" | "phoneE164">, title: string, decision: string, at: Date) {
  const phone = s.phoneE164 ? `…${s.phoneE164.slice(-4)}` : "unknown number";
  await db().decision.create({ data: { brandId, title, decision, rationale: `Sent on WhatsApp from the number ending ${phone}.`, approvedBy: s.email, createdAt: at } });
}

const REPLY = {
  badToken: "That button didn't check out, so nothing was decided. Open the approval in BaseUnicorn instead.",
  expired: "That approval button has expired, so nothing was decided. Open it in BaseUnicorn to decide.",
  notAllowed: "Only an owner or admin can decide approvals. Nothing was changed.",
  missing: "We couldn't find that approval. Nothing was changed.",
};

/** An Approve/Reject tap. Returns the reply to send; never decides unless every check passes. */
export async function handleApprovalButton(s: Sender, token: string, at: Date, deps: InboundDeps = {}): Promise<InboundResult> {
  const site = siteUrl(deps.siteUrl);
  const check = verifyApprovalToken(token, s.phoneE164 ?? "", at);
  if (!check.ok) return { outcome: `approval_refused:${check.reason}`, reply: check.reason === "expired" ? REPLY.expired : REPLY.badToken };
  const a = await db().approval.findFirst({
    where: { id: check.approvalId, brand: { workspaceId: s.workspaceId } },
    include: { brand: { select: { id: true, name: true, currency: true, profile: true } } },
  });
  if (!a) return { outcome: "approval_refused:not_found", reply: REPLY.missing };
  const link = approvalUrl(site, a.brandId, a.id);
  if (!canDecide(s)) return { outcome: "approval_refused:role", reply: `${REPLY.notAllowed}\n${link}`, brandId: a.brandId };
  if (a.status !== "pending") return { outcome: "approval_refused:already_decided", reply: `Already ${a.status === "approved" ? "approved" : a.status}${a.decidedBy ? ` by ${a.decidedBy}` : ""}. Nothing more was done.`, brandId: a.brandId };

  const amount = a.amountMinor != null ? ` (${formatMoney(a.amountMinor, a.brand.currency)})` : "";
  const limit = waApproveLimitMinor(a.brand.profile);
  if (needsWebConfirm(check.decision, a.amountMinor, limit))
    return {
      outcome: "approval_web_confirm",
      reply: `${a.summary}${amount} is above your ${formatMoney(limit, a.brand.currency)} WhatsApp limit, so it needs a confirm in the app. Nothing has happened yet:\n${link}`,
      brandId: a.brandId,
    };

  const decided = await decideApproval(a.id, { decision: check.decision, by: s.email, note: "Decided on WhatsApp", brandId: a.brandId }, { enqueue: deps.enqueue ?? queueEnqueue, now: () => at });
  if (!decided) return { outcome: "approval_refused:already_decided", reply: "Already decided. Nothing more was done.", brandId: a.brandId };
  const verb = check.decision === "approved" ? "Approved" : "Rejected";
  await logDecision(a.brandId, s, `${verb} on WhatsApp: ${a.summary}`.slice(0, 300), `${verb}${amount}`, at);
  return {
    outcome: `approval_${check.decision}`,
    reply: check.decision === "approved" ? `Approved: ${a.summary}${amount}. We'll message you once it's done and checked.` : `Rejected: ${a.summary}. Nothing will be done.`,
    brandId: a.brandId,
  };
}

/** "Open …", "See details" and other link buttons. */
export function handleLinkButton(s: Sender, buttonId: string, deps: InboundDeps = {}): InboundResult | null {
  const site = siteUrl(deps.siteUrl);
  const brand = s.brands[0];
  if (!brand) return null;
  const base = `${site}/app/brand/${brand.id}`;
  const open = /^open:approval:([A-Za-z0-9_-]+)$/.exec(buttonId);
  if (open) return { outcome: "link:approval", reply: `Open it here:\n${base}/approvals/${open[1]}`, brandId: brand.id };
  if (buttonId === "open:today" || buttonId.startsWith("alert:")) return { outcome: "link:today", reply: `Today for ${brand.name}:\n${base}`, brandId: brand.id };
  if (buttonId === "open:approvals") return { outcome: "link:approvals", reply: `Approvals waiting for ${brand.name}:\n${base}`, brandId: brand.id };
  if (buttonId === "open:weekly") return { outcome: "link:weekly", reply: `Your weekly review:\n${base}/runs`, brandId: brand.id };
  return null;
}

/**
 * "PAUSE" (exact command, never a model's reading): owners and admins stop all external writes for every brand in
 * the workspace, through S1's switch. Founder messages keep flowing. "RESUME" only links to Settings: turning writes
 * back on needs a signed-in session.
 */
export async function handlePause(s: Sender, resume: boolean, at: Date, deps: InboundDeps = {}): Promise<InboundResult> {
  const site = siteUrl(deps.siteUrl);
  const first = s.brands[0];
  const settings = first ? `${site}/app/brand/${first.id}/settings` : `${site}/app`;
  if (resume) return { outcome: "resume:link", reply: `To turn writes back on, open Settings → External writes:\n${settings}`, brandId: first?.id };
  if (!canDecide(s)) return { outcome: "pause_refused:role", reply: "Only an owner or admin can pause writes. Nothing was changed.", brandId: first?.id };
  if (!first) return { outcome: "pause:no_brand", reply: "You don't have a brand set up yet, so there is nothing to pause." };
  const brands = await db().brand.findMany({ where: { workspaceId: s.workspaceId }, select: { id: true, name: true, writesPausedAt: true } });
  for (const b of brands.filter((x) => !x.writesPausedAt)) {
    await setWritesPaused(b.id, true, `user:${s.memberId}`, at);
    await logDecision(b.id, s, "Paused all external writes from WhatsApp", "Pause all external writes", at);
  }
  const names = brands.map((b) => b.name).join(", ");
  return {
    outcome: `paused:${brands.filter((x) => !x.writesPausedAt).length}`,
    reply: `Paused. Nothing will be written to your store or tools for ${names} until you resume. You'll still get alerts and approvals here.\nResume in Settings: ${settings}`,
    brandId: first.id,
  };
}

/** Entry point for one ordinary inbound message (after opt-in/STOP/mute were handled in core). */
export async function handleFounderMessage(m: { channelId: string; messageId: string; text: string | null; buttonId: string | null; at: Date }, deps: InboundDeps = {}): Promise<InboundResult> {
  const s = await loadSender(m.channelId);
  if (m.buttonId && isApprovalToken(m.buttonId)) return handleApprovalButton(s, m.buttonId, m.at, deps);
  if (m.buttonId?.startsWith("approve:") || m.buttonId?.startsWith("reject:")) return { outcome: "approval_refused:unsigned", reply: REPLY.badToken };
  if (m.buttonId) {
    const link = handleLinkButton(s, m.buttonId, deps);
    if (link) return link;
  }
  const text = (m.text ?? "").trim();
  if (!text) return { outcome: "empty", reply: null };
  const command = ruleClassify(text);
  if (command.intent === "pause") return handlePause(s, !!command.resume, m.at, deps);
  try {
    return await answerQuestion(s, text, m.at, `wa-qa:${m.messageId}`, { siteUrl: deps.siteUrl, ...deps.qa });
  } catch (e) {
    // Answer with the link rather than fail the receipt: a retry would only re-bill the classifier.
    console.error("[engine] qa failed", e);
    return { outcome: "qa:error", reply: `Something went wrong reading your numbers. Open in dashboard: ${siteUrl(deps.siteUrl)}/app`, brandId: s.brands[0]?.id };
  }
}
