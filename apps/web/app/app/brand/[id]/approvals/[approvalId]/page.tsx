import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@baseunicorn/core/db";
import { ApprovalCard } from "@/components/cockpit/approval-card";
import { ago, Empty, money, Section } from "@/components/cockpit/ui";
import { pendingApprovals } from "@/lib/approvals";
import { canManage, pageAccess } from "@/lib/cockpit";

export const metadata: Metadata = { title: "Approval" };
export const dynamic = "force-dynamic";

/**
 * One approval, the landing page for WhatsApp's "Open" button and the web confirm for approvals above the brand's
 * WhatsApp limit (LAUNCH_SPRINT §4.3). Signed in, owners/admins of this brand decide here with the usual card.
 */
export default async function ApprovalPage({ params }: { params: Promise<{ id: string; approvalId: string }> }) {
  const { id, approvalId } = await params;
  const { brand, role } = await pageAccess(id);
  const row = await db().approval.findFirst({ where: { id: approvalId, brandId: id }, select: { status: true, summary: true, amountMinor: true, decidedBy: true, decidedAt: true, note: true, taskId: true } });
  if (!row) notFound();
  const pending = row.status === "pending" ? (await pendingApprovals(id, row.taskId)).find((a) => a.id === approvalId) : undefined;
  return (
    <div>
      <Link href={`/app/brand/${id}`} className="label text-xs text-ink/60 hover:text-ink">← today</Link>
      <Section title={pending ? "Awaiting your approval" : "Already decided"}>
        {pending ? (
          <ApprovalCard a={pending} currency={brand.currency} canDecide={canManage(role)} back={`/approvals/${approvalId}`} />
        ) : (
          <Empty>
            {row.summary}
            {row.amountMinor != null && <> ({money(row.amountMinor, brand.currency)})</>}: {row.status}
            {row.decidedBy && <> by {row.decidedBy}</>}
            {row.decidedAt && <> {ago(row.decidedAt)}</>}
            {row.note && <>. Note: {row.note}</>}
          </Empty>
        )}
      </Section>
    </div>
  );
}
