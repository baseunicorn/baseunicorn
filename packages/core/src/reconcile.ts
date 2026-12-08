/**
 * The brand's stored source-of-truth policy and reconciliation tasks (V2-1; SPEC_v2 §6.3).
 * When two sources disagree and the policy doesn't decide, deterministic code raises exactly one `Task`
 * per conflict (same domain, subject and values); the founder sees both values, their sources and timestamps.
 */
import { createHash } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { type BrandDataPolicy, mergePolicy, type PolicyDomain, POLICY_DOMAIN_LABEL, policyFromStored } from "./data-policy";
import { db } from "./db";

export async function loadDataPolicy(brandId: string): Promise<BrandDataPolicy> {
  const b = await db().brand.findUniqueOrThrow({ where: { id: brandId }, select: { dataPolicy: true } });
  return policyFromStored(b.dataPolicy);
}

/** Validates the change (core/data-policy.ts mergePolicy) and stores the full policy. Returns the new policy. */
export async function saveDataPolicy(brandId: string, change: Partial<Record<PolicyDomain, unknown>>): Promise<BrandDataPolicy> {
  const next = mergePolicy(await loadDataPolicy(brandId), change);
  await db().brand.update({ where: { id: brandId }, data: { dataPolicy: next as Prisma.InputJsonValue } });
  return next;
}

/** One side of a disagreement, as the founder sees it. */
export type ConflictSide = { source: string; label: string; display: string; at: Date | null; atLabel: string };

export type ConflictInput = {
  domain: PolicyDomain;
  /** What the values are about, stable across runs, e.g. the SKU. */
  subject: string;
  subjectLabel: string;
  sides: ConflictSide[];
  /** Resolver's reason (core/data-policy.ts resolve), kept for logs and tests. */
  reason: string;
  /** What we use meanwhile, in words. */
  meanwhile: string;
};

const fingerprint = (sides: ConflictSide[]) =>
  createHash("sha256").update(sides.map((s) => `${s.source}=${s.display}`).sort().join("|")).digest("hex").slice(0, 16);

const keyPrefix = (brandId: string, domain: PolicyDomain, subject: string) => `conflict:${brandId}:${domain}:${subject}:`;
export const conflictKey = (brandId: string, c: Pick<ConflictInput, "domain" | "subject" | "sides">) => keyPrefix(brandId, c.domain, c.subject) + fingerprint(c.sides);

const day = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : "date unknown");

export function conflictTaskBody(c: ConflictInput) {
  return [
    `${POLICY_DOMAIN_LABEL[c.domain]} for ${c.subjectLabel} disagrees between sources.`,
    "",
    ...c.sides.map((s) => `- ${s.label}: ${s.display} (${s.atLabel} ${day(s.at)})`),
    "",
    `Why this is a task: your source-of-truth policy doesn't pick a winner for ${POLICY_DOMAIN_LABEL[c.domain].toLowerCase().replace("(cogs)", "(COGS)")}, so we flag it instead of overwriting either figure.`,
    `Meanwhile: ${c.meanwhile}`,
    "To resolve: correct the wrong figure at its source, or choose which source wins in Settings → Source of truth.",
  ].join("\n");
}

/**
 * Raises one reconciliation task per conflict, deduped by domain + subject + values, so the same disagreement
 * never makes a second task (even after the founder closes the first). Open tasks for the same subject whose
 * values no longer match are closed. Returns how many tasks were created.
 */
export async function raiseConflictTasks(brandId: string, domain: PolicyDomain, conflicts: ConflictInput[]) {
  const live = new Set(conflicts.map((c) => conflictKey(brandId, c)));
  let created = 0;
  for (const c of conflicts) {
    const r = await db().task.createMany({
      data: [{ brandId, title: `${POLICY_DOMAIN_LABEL[c.domain]} for ${c.subjectLabel}: sources disagree`, body: conflictTaskBody(c), origin: "system", createdBy: "system:reconcile", priority: 1, dedupeKey: conflictKey(brandId, c) }],
      skipDuplicates: true,
    });
    created += r.count;
  }
  await closeStaleConflictTasks(brandId, domain, live);
  return { created };
}

/** Open conflict tasks of this domain that no current conflict matches: the sources agree now, or the policy decides. */
async function closeStaleConflictTasks(brandId: string, domain: PolicyDomain, live: Set<string>) {
  const open = await db().task.findMany({ where: { brandId, status: { in: ["todo", "blocked"] }, dedupeKey: { startsWith: `conflict:${brandId}:${domain}:` } }, select: { id: true, dedupeKey: true } });
  const stale = open.filter((t) => !live.has(t.dedupeKey!));
  if (!stale.length) return;
  const note = "Closed automatically: the sources agree now, or the data policy decides which one wins.";
  await db().$transaction([
    db().task.updateMany({ where: { brandId, id: { in: stale.map((t) => t.id) } }, data: { status: "done", result: note } }),
    db().taskComment.createMany({ data: stale.map((t) => ({ taskId: t.id, author: "system", body: note })) }),
  ]);
}
