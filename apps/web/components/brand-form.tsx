"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { LabelJson } from "@baseunicorn/core/schemas";
import { track } from "./analytics";
import { CountryCategory, FormError, submitKit, symbolFor } from "./form-bits";

const CHANNELS = ["D2C website", "Amazon", "Flipkart", "Quick commerce", "Retail", "Instagram/WhatsApp", "Other marketplaces"];

type Label = Partial<LabelJson>;

export function BrandForm() {
  const router = useRouter();
  const [f, setF] = useState({ storeUrl: "", productName: "", brandName: "", description: "", country: "IN", category: "supplements", mrp: "", netQuantity: "", claims: "", monthlyOrders: "", codShare: "", rtoRate: "", adSpendShare: "", repeatRate: "" });
  const [channels, setChannels] = useState<string[]>([]);
  const [label, setLabel] = useState<Label>({});
  const [showLabel, setShowLabel] = useState(false);
  const [busy, setBusy] = useState(false);
  const [fetching, setFetching] = useState<"" | "url" | "photo">("");
  const [note, setNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof typeof f) => (v: string) => setF((x) => ({ ...x, [k]: v }));
  const num = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => set(k)(e.target.value.replace(/[^\d.]/g, ""));
  const sym = symbolFor(f.country);
  const L = (k: keyof Label) => (e: React.ChangeEvent<HTMLInputElement>) => setLabel((x) => ({ ...x, [k]: e.target.value }));

  async function readStore() {
    if (!f.storeUrl) return;
    setFetching("url");
    setNote(null);
    const res = await fetch("/api/extract/store", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ url: f.storeUrl }) });
    const j = await res.json().catch(() => ({}));
    setFetching("");
    if (!res.ok) return setNote(j.error ?? "Couldn't read that page.");
    const x = j.facts ?? {};
    setF((s) => ({ ...s, productName: x.productName || s.productName, brandName: x.brandName || s.brandName, description: x.description || s.description, mrp: x.price ? String(x.price) : s.mrp, netQuantity: x.netQuantity || s.netQuantity, claims: x.claims?.length ? x.claims.join(", ") : s.claims }));
    setNote("Filled from your store page — check the fields below.");
  }

  async function readPhoto(file: File) {
    setFetching("photo");
    setNote(null);
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/extract/label", { method: "POST", body: fd });
    const j = await res.json().catch(() => ({}));
    setFetching("");
    setShowLabel(true);
    if (!res.ok) return setNote(j.error ?? "Couldn't read the label.");
    setLabel(j.label ?? {});
    setNote("Label read by Claude Haiku — check every field before you trust it.");
  }

  const labelPayload = (): Label | undefined => {
    const l: Label = { ...label };
    if (typeof l.ingredients === "string") l.ingredients = (l.ingredients as string).split(",").map((s) => s.trim()).filter(Boolean);
    if (typeof l.allergens === "string") l.allergens = (l.allergens as string).split(",").map((s) => s.trim()).filter(Boolean);
    if (typeof l.warnings === "string") l.warnings = (l.warnings as string).split(",").map((s) => s.trim()).filter(Boolean);
    if (typeof l.claims === "string") l.claims = (l.claims as string).split(",").map((s) => s.trim()).filter(Boolean);
    if (typeof l.nutrition === "string") l.nutrition = (l.nutrition as string).trim() ? { panel: l.nutrition as string } : undefined;
    const cleaned = Object.fromEntries(Object.entries(l).filter(([, v]) => v !== "" && v !== undefined && !(Array.isArray(v) && !v.length)));
    return Object.keys(cleaned).length ? (cleaned as Label) : undefined;
  };

  const txt = (v: unknown) => (Array.isArray(v) ? v.join(", ") : typeof v === "object" && v ? Object.entries(v).map(([k, x]) => `${k}: ${x}`).join("; ") : ((v as string) ?? ""));

  return (
    <form
      className="space-y-7"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError(null);
        const r = await submitKit({ path: "brand", ...f, channels, label: labelPayload() });
        if (r.error) {
          setError(r.error);
          setBusy(false);
          return;
        }
        track("kit_started", { path: "brand", country: f.country, category: f.category });
        router.push(`/kit/${r.id}`);
      }}
    >
      <fieldset className="space-y-3 rounded-[14px] border border-hair bg-canvas p-5">
        <legend className="px-1 text-[13px] font-medium text-fg-2">Fast lane (optional)</legend>
        <label className="label-text" htmlFor="url">Your product page URL</label>
        <div className="flex flex-col sm:flex-row gap-2">
          <input id="url" className="field" type="url" placeholder="https://yourbrand.com/products/hero-product" value={f.storeUrl} onChange={(e) => set("storeUrl")(e.target.value)} />
          <button type="button" onClick={readStore} className="btn btn-dark shrink-0" disabled={!f.storeUrl || fetching !== ""}>{fetching === "url" ? "Reading…" : "Read my page"}</button>
        </div>
        <p className="hint">Works best with Shopify product pages. We don&apos;t read Amazon or other marketplace pages — their terms don&apos;t allow it.</p>
        <div className="pt-2">
          <label className="label-text" htmlFor="photo">…or upload a label photo</label>
          <input id="photo" type="file" accept="image/jpeg,image/png,image/webp" className="block w-full text-sm text-fg-2 file:mr-3 file:h-10 file:cursor-pointer file:rounded-[10px] file:border file:border-hair file:bg-white file:px-4 file:font-semibold file:text-fg hover:file:bg-canvas" onChange={(e) => e.target.files?.[0] && readPhoto(e.target.files[0])} disabled={fetching !== ""} />
          {fetching === "photo" && <p className="hint">Reading your label…</p>}
        </div>
        {note && <p className="rounded-[10px] bg-amber-soft px-3 py-2 text-sm text-fg">{note}</p>}
      </fieldset>

      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label className="label-text" htmlFor="pn">Product name</label>
          <input id="pn" className="field" required minLength={2} value={f.productName} onChange={(e) => set("productName")(e.target.value)} placeholder="e.g. Ashwagandha sleep gummies" />
        </div>
        <div>
          <label className="label-text" htmlFor="bn">Brand name</label>
          <input id="bn" className="field" value={f.brandName} onChange={(e) => set("brandName")(e.target.value)} placeholder="e.g. Calmora" />
        </div>
      </div>
      <div>
        <label className="label-text" htmlFor="desc">Product description</label>
        <textarea id="desc" className="field min-h-24 !h-auto" value={f.description} onChange={(e) => set("description")(e.target.value)} placeholder="Paste your listing description" />
      </div>
      <CountryCategory country={f.country} category={f.category} onCountry={set("country")} onCategory={set("category")} />
      <div className="grid sm:grid-cols-3 gap-4">
        <div>
          <label className="label-text" htmlFor="mrp">MRP / shelf price</label>
          <div className="relative"><span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted">{sym}</span><input id="mrp" inputMode="decimal" className="field !pl-12" value={f.mrp} onChange={num("mrp")} /></div>
        </div>
        <div>
          <label className="label-text" htmlFor="nq">Net quantity</label>
          <input id="nq" className="field" value={f.netQuantity} onChange={(e) => set("netQuantity")(e.target.value)} placeholder="e.g. 60 gummies" />
        </div>
        <div>
          <label className="label-text" htmlFor="claims">Claims on pack</label>
          <input id="claims" className="field" value={f.claims} onChange={(e) => set("claims")(e.target.value)} placeholder="comma separated" />
        </div>
      </div>
      <div>
        <span className="label-text">Where you sell today</span>
        <div className="flex flex-wrap gap-2">
          {CHANNELS.map((c) => {
            const on = channels.includes(c);
            return (
              <button type="button" key={c} onClick={() => setChannels((x) => (on ? x.filter((y) => y !== c) : [...x, c]))} className="tab" aria-pressed={on}>
                {on ? "✓ " : ""}{c}
              </button>
            );
          })}
        </div>
      </div>
      <fieldset>
        <legend className="label-text">Your numbers <span className="font-normal text-muted">(rough is fine — sharper numbers, sharper audit)</span></legend>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {([
            ["monthlyOrders", "Orders / month", ""],
            ["codShare", "Cash-on-delivery orders", "%"],
            ["rtoRate", "COD orders returned", "%"],
            ["adSpendShare", "Ad spend, % of sales", "%"],
            ["repeatRate", "Buy again within 90 days", "%"],
          ] as const).map(([k, l, suffix]) => (
            <div key={k}>
              <label className="text-xs text-muted block mb-1" htmlFor={k}>{l}</label>
              <div className="relative">
                <input id={k} inputMode="decimal" className="field !py-2.5" value={f[k]} onChange={num(k)} />
                {suffix && <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted text-sm">{suffix}</span>}
              </div>
            </div>
          ))}
        </div>
      </fieldset>

      <div className="overflow-hidden rounded-[14px] border border-hair">
        <button type="button" onClick={() => setShowLabel((x) => !x)} aria-expanded={showLabel} className="flex w-full items-center justify-between px-5 py-4 text-left transition-colors hover:bg-canvas">
          <span><span className="font-semibold">Label fields</span> <span className="text-sm text-muted">— fill these to run a cited label check</span></span>
          <span aria-hidden className="text-lg text-brand">{showLabel ? "−" : "+"}</span>
        </button>
        {showLabel && (
          <div className="px-5 pb-5 grid sm:grid-cols-2 gap-3 border-t border-line pt-4">
            {([
              ["product_name", "Product name on label"], ["net_quantity", "Net quantity"], ["unit", "Unit (g, ml, count)"], ["mrp", "MRP printed"],
              ["batch", "Batch / lot no."], ["mfg_date", "Mfg date"], ["expiry_date", "Expiry / use by"], ["best_before", "Best before"],
              ["fssai_license_number", "FSSAI licence no."], ["veg_symbol", "Veg / non-veg symbol"], ["country_of_origin", "Country of origin"], ["usage", "Directions for use"],
            ] as const).map(([k, l]) => (
              <div key={k}>
                <label className="text-xs text-muted block mb-1" htmlFor={`l-${k}`}>{l}</label>
                <input id={`l-${k}`} className="field !py-2.5" value={txt(label[k])} onChange={L(k)} />
              </div>
            ))}
            {([["ingredients", "Ingredients (comma separated)"], ["allergens", "Allergens"], ["warnings", "Advisories / warnings"], ["nutrition", "Nutrition panel (paste)"]] as const).map(([k, l]) => (
              <div key={k} className="sm:col-span-2">
                <label className="text-xs text-muted block mb-1" htmlFor={`l-${k}`}>{l}</label>
                <input id={`l-${k}`} className="field !py-2.5" value={txt(label[k])} onChange={L(k)} />
              </div>
            ))}
            <div>
              <label className="text-xs text-muted block mb-1" htmlFor="l-mname">Manufacturer name</label>
              <input id="l-mname" className="field !py-2.5" value={label.manufacturer?.name ?? ""} onChange={(e) => setLabel((x) => ({ ...x, manufacturer: { ...x.manufacturer, name: e.target.value } }))} />
            </div>
            <div>
              <label className="text-xs text-muted block mb-1" htmlFor="l-maddr">Manufacturer address</label>
              <input id="l-maddr" className="field !py-2.5" value={label.manufacturer?.address ?? ""} onChange={(e) => setLabel((x) => ({ ...x, manufacturer: { ...x.manufacturer, address: e.target.value } }))} />
            </div>
            <div>
              <label className="text-xs text-muted block mb-1" htmlFor="l-cc">Customer care phone / email</label>
              <input id="l-cc" className="field !py-2.5" value={label.customer_care?.phone ?? label.customer_care?.email ?? ""} onChange={(e) => setLabel((x) => ({ ...x, customer_care: e.target.value.includes("@") ? { email: e.target.value } : { phone: e.target.value } }))} />
            </div>
          </div>
        )}
      </div>

      <FormError error={error} />
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <button className="btn btn-lg btn-primary" disabled={busy}>{busy ? "Checking your brand…" : "Audit my brand"}</button>
        <span className="text-xs text-muted">Free. Your data stays in this kit.</span>
      </div>
    </form>
  );
}
