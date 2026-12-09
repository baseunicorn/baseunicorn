import type { Metadata } from "next";
import { waApproveLimitMinor } from "@baseunicorn/core/approval-token";
import { MASTER_CHOICES, MASTER_LABEL, POLICY_DOMAIN_LABEL, PolicyDomain, policyFromStored } from "@baseunicorn/core/data-policy";
import { db } from "@baseunicorn/core/db";
import { fromMinor } from "@baseunicorn/core/money";
import { opsAssumptions } from "@baseunicorn/core/ops";
import { entitlements } from "@baseunicorn/core/plans";
import { caps } from "@baseunicorn/core/runtime";
import { Section, Table } from "@/components/cockpit/ui";
import { canManage, pageAccess } from "@/lib/cockpit";
import { invite, saveDataPolicyAction, saveSettings, setWritesPausedAction } from "../actions";

const WRITE_BACK: Record<string, string> = { none: "Read only", draft_only: "Drafts only", approved: "With your approval" };

export const metadata: Metadata = { title: "Settings" };
export const dynamic = "force-dynamic";

export default async function Settings({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { brand, role, workspace } = await pageAccess(id);
  const manage = canManage(role);
  const ent = entitlements(workspace, { billing: caps().billing });
  const ops = opsAssumptions(brand.profile);
  const members = await db().membership.findMany({ where: { workspaceId: workspace.id }, include: { user: { select: { email: true } } }, orderBy: { createdAt: "asc" } });
  const policy = policyFromStored(brand.dataPolicy);
  const cur = brand.currency;
  const major = (m: number) => fromMinor(m, cur);
  const field = (name: string, label: string, value: string | number, hint?: string, type = "text") => (
    <label className="block">
      <span className="label-text">{label}</span>
      <input name={name} defaultValue={value} type={type} className="field" disabled={!manage} />
      {hint && <span className="mt-1 block text-xs text-ink/50">{hint}</span>}
    </label>
  );

  return (
    <div>
      <Section title="Plan">
        <div className="border border-line bg-white p-6 text-sm text-ink/80">
          <p className="display text-[24px] capitalize text-ink">{ent.plan}{ent.trial ? " (trial)" : ""}</p>
          <p className="mt-2">
            {caps().billing
              ? ent.trial && ent.trialEndsAt
                ? `Your Growth trial ends on ${ent.trialEndsAt.toISOString().slice(0, 10)}. After that you're on ${workspace.plan}.`
                : `Brands: ${ent.brands ?? "unlimited"} · seats: ${ent.seats ?? "unlimited"} · connectors: ${ent.connectors ?? "unlimited"}.`
              : "Running on your own machine or server: every team and connector is on, with your own AI key."}
          </p>
        </div>
      </Section>

      <Section title="External writes" aside={<span className="text-xs text-ink/50">One switch for every change we make in your tools</span>}>
        <div className="flex flex-wrap items-center justify-between gap-4 border border-line bg-white p-6 text-sm text-ink/80">
          <p className="max-w-2xl">
            {brand.writesPausedAt
              ? <><strong className="text-rose">Paused since {brand.writesPausedAt.toISOString().slice(0, 16).replace("T", " ")} UTC.</strong> Nothing is changed in Shopify or any other tool, even if you approve it. Reading data, briefs and drafts carry on.</>
              : "Live. Approved changes (prices, discounts, and later orders and messages) are sent to your tools and read back to confirm. Pause to stop every change at once; reading data, briefs and drafts carry on."}
          </p>
          {manage && (
            <form action={setWritesPausedAction}>
              <input type="hidden" name="brandId" value={id} />
              <input type="hidden" name="paused" value={brand.writesPausedAt ? "0" : "1"} />
              <button className={`btn btn-sm ${brand.writesPausedAt ? "btn-ink" : "btn-ghost"}`}>{brand.writesPausedAt ? "Resume writes" : "Pause all writes"}</button>
            </form>
          )}
        </div>
      </Section>

      <form action={saveSettings}>
        <input type="hidden" name="brandId" value={id} />
        <Section title="Brand and guardrails">
          <div className="grid gap-5 border border-line bg-white p-6 sm:grid-cols-2">
            {field("name", "Brand name", brand.name)}
            {field("timezone", "Timezone", brand.timezone, "Routines run on this clock, e.g. Asia/Kolkata")}
            {field("approvalThreshold", `Ask me before any spend above (${cur})`, major(brand.approvalThresholdMinor), "Writes with money above this always wait for you. Irreversible actions always wait, whatever the amount.")}
            {field("monthlyAiBudget", `Monthly AI budget (${cur})`, major(brand.monthlyAiBudgetMinor), "Agents stop when this month's AI cost reaches it. 0 = no cap.")}
            {field("waApproveLimit", `Approve on WhatsApp up to (${cur})`, major(waApproveLimitMinor(brand.profile)), "Above this per action, the WhatsApp Approve button opens the app to confirm instead.")}
          </div>
        </Section>
        <Section title="Margin assumptions" aside={<span className="text-xs text-ink/50">Used for CM2 when the store doesn&apos;t know the real cost</span>}>
          <div className="grid gap-5 border border-line bg-white p-6 sm:grid-cols-3">
            {field("shippingPerOrder", `Forward shipping per order (${cur})`, major(ops.shippingPerOrderMinor))}
            {field("rtoReturnShipping", `Return shipping on RTO (${cur})`, major(ops.rtoReturnShippingMinor))}
            {field("packagingPerOrder", `Packaging per order (${cur})`, major(ops.packagingPerOrderMinor))}
            {field("paymentFeePct", "Payment gateway fee (%)", ops.paymentFeeBps / 100)}
            {field("codFee", `COD fee per delivered order (${cur})`, major(ops.codFeeMinor))}
            {field("lowCoverDays", "Reorder alert below (days of cover)", ops.lowCoverDays)}
          </div>
        </Section>
        {manage && <button className="btn btn-ink mt-5">Save settings</button>}
      </form>

      <form action={saveDataPolicyAction}>
        <input type="hidden" name="brandId" value={id} />
        <Section title="Source of truth" aside={<span className="text-xs text-ink/50">Which tool we believe when two disagree</span>}>
          <p className="mb-4 max-w-2xl text-sm text-ink/70">
            For each kind of data, pick the tool that is the master. When another source disagrees, either the master wins, or we flag it: the number is marked <strong>conflict</strong> and you get a task showing both values. We never overwrite silently.
          </p>
          <Table head={["Data", "Master", "When another source disagrees", "Changes back to the tool"]}>
            {PolicyDomain.options.map((d) => {
              const p = policy[d];
              const choices = MASTER_CHOICES[d];
              return (
                <tr key={d}>
                  <td className="min-w-40">{POLICY_DOMAIN_LABEL[d]}</td>
                  <td>
                    {choices.length > 1 ? (
                      <select name={`${d}.master`} defaultValue={p.master} className="field min-w-44" disabled={!manage} aria-label={`${POLICY_DOMAIN_LABEL[d]} master`}>
                        {choices.map((c) => <option key={c} value={c}>{MASTER_LABEL[c] ?? c}</option>)}
                      </select>
                    ) : (
                      <span className="text-sm">{MASTER_LABEL[p.master] ?? p.master}</span>
                    )}
                  </td>
                  <td>
                    <select name={`${d}.onConflict`} defaultValue={p.onConflict} className="field min-w-48" disabled={!manage} aria-label={`${POLICY_DOMAIN_LABEL[d]} conflict rule`}>
                      <option value="flag">Flag it and give me a task</option>
                      <option value="prefer_master">The master wins</option>
                    </select>
                  </td>
                  <td className="text-xs text-ink/60">{WRITE_BACK[p.writeBack] ?? p.writeBack}</td>
                </tr>
              );
            })}
          </Table>
          <p className="mt-2 text-xs text-ink/50">
            Unit cost compares your Costs page with Shopify&apos;s cost field. Until you decide, margins use your Costs page and mark the line conflict. Shipments, payments and ad spend always belong to the tool that created them.
          </p>
        </Section>
        {manage ? <button className="btn btn-ink mt-5">Save source of truth</button> : <p className="mt-3 text-sm text-ink/60">Only the brand&apos;s owner or an admin can change this.</p>}
      </form>

      <Section title={`Members (${members.length}${ent.seats != null ? ` of ${ent.seats}` : ""})`}>
        <Table head={["Email", "Role"]}>
          {members.map((m) => (
            <tr key={m.userId}><td>{m.user.email}</td><td className="label text-xs">{m.role}</td></tr>
          ))}
        </Table>
        {manage && (
          <form action={invite} className="mt-3 flex flex-col gap-2 sm:flex-row">
            <input type="hidden" name="brandId" value={id} />
            <input name="email" type="email" required className="field flex-1" placeholder="teammate@yourbrand.com" aria-label="Email" />
            <select name="role" className="field sm:w-36" aria-label="Role" defaultValue="member">
              <option value="member">member</option>
              <option value="admin">admin</option>
            </select>
            <button className="btn btn-ink btn-sm">Add</button>
          </form>
        )}
        <p className="mt-2 text-xs text-ink/50">Members see everything and can give tasks. Owners and admins also approve, hire, connect stores and change settings.</p>
      </Section>
    </div>
  );
}
