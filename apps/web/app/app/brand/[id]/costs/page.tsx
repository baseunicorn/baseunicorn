import type { Metadata } from "next";
import { COST_KIND_LABEL, costOverview, CostKind } from "@baseunicorn/core/costs";
import { Empty, money, Section, Table } from "@/components/cockpit/ui";
import { canManage, pageAccess } from "@/lib/cockpit";
import { importCosts, saveCost } from "../actions";

export const metadata: Metadata = { title: "Costs" };
export const dynamic = "force-dynamic";

const SOURCE: Record<string, string> = { cost_book: "Your cost", store: "Shopify's cost" };

/** What each product really costs per unit. Your figures here win over the store's cost field (SPEC_v2 §6.2). */
export default async function Costs({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { brand, role } = await pageAccess(id);
  const manage = canManage(role);
  const cur = brand.currency;
  const o = await costOverview(id);

  return (
    <div>
      <Section title="Product costs" aside={<span className="text-xs text-ink/50">{o.rows.length ? [o.missing ? `${o.missing} of ${o.rows.length} products have no cost` : "Every product has a cost", o.conflicts ? `${o.conflicts} disagree with Shopify` : ""].filter(Boolean).join(" · ") : ""}</span>}>
        <p className="mb-4 max-w-2xl text-sm text-ink/70">
          What one unit costs you, landed: product, packaging and inbound freight. Margins (CM1–CM3) use your figure, or Shopify&apos;s cost field when you have none. When both exist and differ, your <a className="underline" href={`/app/brand/${id}/settings`}>source-of-truth policy</a> decides; if it says flag, we use your figure, mark it <strong>conflict</strong> and open a task. A product with neither shows as <strong>missing</strong>, and the margin is marked as understated.
        </p>
        {o.rows.length === 0 ? (
          <Empty>No products yet. Connect Shopify or load demo data first (Connections).</Empty>
        ) : (
          <Table head={["Product", "SKU", "Price", "Unit cost", "From", "Made of"]}>
            {o.rows.map((r) => (
              <tr key={r.variantId}>
                <td className="min-w-48">{r.name}</td>
                <td className="label text-xs">{r.sku || <span className="text-rose">no SKU</span>}</td>
                <td className="label whitespace-nowrap text-xs">{money(r.priceMinor, cur)}</td>
                <td className="label whitespace-nowrap text-xs">
                  {r.landed.unitCostMinor == null ? <span className="text-rose">missing</span> : money(r.landed.unitCostMinor, cur)}
                  {r.landed.confidence === "estimated" && <span className="ml-2 text-gold">estimated</span>}
                  {r.landed.conflict && <span className="ml-2 text-rose" title={`Shopify says ${money(r.landed.conflict.storeMinor, cur)}`}>conflict</span>}
                </td>
                <td className="text-xs text-ink/60">{r.landed.source ? SOURCE[r.landed.source] : "—"}</td>
                <td className="text-xs text-ink/60">
                  {(() => {
                    // When Shopify's cost wins by policy, the book's COGS isn't part of the figure.
                    const parts = r.active.filter((c) => r.landed.source !== "store" || c.kind !== "cogs").map((c) => `${COST_KIND_LABEL[c.kind]} ${money(c.amountMinor, cur)}`);
                    if (r.landed.source === "store") parts.unshift(r.active.some((c) => c.kind === "cogs") ? "Shopify unit cost (wins by your policy)" : "Shopify unit cost");
                    return parts.length ? parts.join(" + ") : "—";
                  })()}
                  {r.landed.conflict && <span className="block text-rose">Shopify says {money(r.landed.conflict.storeMinor, cur)} · see Tasks</span>}
                </td>
              </tr>
            ))}
          </Table>
        )}
        {o.orphanSkus.length > 0 && <p className="mt-2 text-xs text-ink/50">Costs saved for SKUs not in the store: {o.orphanSkus.join(", ")}. They apply if those SKUs appear in orders.</p>}
      </Section>

      {manage ? (
        <div className="mt-12 grid items-start gap-8 lg:grid-cols-2">
          <Section title="Add or change a cost">
            <form action={saveCost} className="grid gap-4 border border-line bg-white p-6 sm:grid-cols-2">
              <input type="hidden" name="brandId" value={id} />
              <label className="block">
                <span className="label-text">SKU</span>
                <input name="sku" required className="field" list="skus" placeholder="WPI-1KG-CHOC" />
                <datalist id="skus">{o.rows.filter((r) => r.sku).map((r) => <option key={r.variantId} value={r.sku}>{r.name}</option>)}</datalist>
              </label>
              <label className="block">
                <span className="label-text">What it is</span>
                <select name="kind" className="field" defaultValue="cogs">
                  {CostKind.options.map((k) => <option key={k} value={k}>{COST_KIND_LABEL[k]}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="label-text">Per unit ({cur})</span>
                <input name="amount" required inputMode="decimal" className="field" placeholder="1100.00" />
              </label>
              <label className="block">
                <span className="label-text">Applies from</span>
                <input name="effectiveFrom" type="date" className="field" />
                <span className="mt-1 block text-xs text-ink/50">Leave empty to apply to every past order too.</span>
              </label>
              <label className="block">
                <span className="label-text">How sure</span>
                <select name="confidence" className="field" defaultValue="verified">
                  <option value="verified">From an invoice or the books</option>
                  <option value="estimated">My estimate</option>
                </select>
              </label>
              <label className="block">
                <span className="label-text">Note</span>
                <input name="note" className="field" placeholder="Manufacturer invoice #1042" maxLength={500} />
              </label>
              <div className="sm:col-span-2"><button className="btn btn-ink btn-sm">Save cost</button></div>
            </form>
          </Section>
          <Section title="Import a cost sheet">
            <form action={importCosts} className="grid gap-4 border border-line bg-white p-6">
              <input type="hidden" name="brandId" value={id} />
              <p className="text-sm text-ink/70">
                CSV with a header row. Needs <code>sku</code> and <code>amount</code> ({cur} per unit). Optional: <code>kind</code> (cogs, packaging, inbound_freight, other), <code>effective_from</code> (2026-04-01), <code>confidence</code> (verified or estimated), <code>note</code>.
              </p>
              <input name="file" type="file" accept=".csv,text/csv" className="text-sm" aria-label="CSV file" />
              <textarea name="csv" rows={5} className="field font-mono text-xs" placeholder={"sku,amount,kind\nWPI-1KG-CHOC,1100,cogs\nWPI-1KG-CHOC,45,packaging"} aria-label="Or paste the rows" />
              <div><button className="btn btn-ink btn-sm">Import</button></div>
            </form>
          </Section>
        </div>
      ) : (
        <p className="mt-6 text-sm text-ink/60">Only the brand&apos;s owner or an admin can change costs.</p>
      )}
    </div>
  );
}
