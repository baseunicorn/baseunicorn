"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { track } from "./analytics";
import { CountryCategory, FormError, submitKit, symbolFor } from "./form-bits";

const EXAMPLES = ["Protein coffee for gym-goers", "Ashwagandha sleep gummies", "Millet cookies for kids' tiffin", "Fragrance-free sunscreen for oily skin", "Cold-pressed coconut oil for cooking"];

export function IdeaForm() {
  const router = useRouter();
  const [f, setF] = useState({ idea: "", details: "", country: "IN", category: "supplements", targetPrice: "", budget: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof typeof f) => (v: string) => setF((x) => ({ ...x, [k]: v }));
  const sym = symbolFor(f.country);

  return (
    <form
      className="space-y-6"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError(null);
        const r = await submitKit({ path: "idea", ...f });
        if (r.error) {
          setError(r.error);
          setBusy(false);
          return;
        }
        track("kit_started", { path: "idea", country: f.country, category: f.category });
        router.push(`/kit/${r.id}`);
      }}
    >
      <div>
        <label className="label-text" htmlFor="idea">What do you want to make?</label>
        <input id="idea" className="field !h-12 !text-base" required minLength={3} maxLength={280} placeholder="e.g. Protein coffee for gym-goers" value={f.idea} onChange={(e) => set("idea")(e.target.value)} autoFocus />
        <div className="mt-2 flex flex-wrap gap-1.5">
          {EXAMPLES.map((x) => (
            <button type="button" key={x} onClick={() => set("idea")(x)} className="tab !h-8 !text-xs">{x}</button>
          ))}
        </div>
      </div>
      <div>
        <label className="label-text" htmlFor="details">Anything else? <span className="font-normal text-muted">(optional)</span></label>
        <textarea id="details" className="field min-h-24 !h-auto" maxLength={2000} placeholder="Who it's for, what makes it different, format you imagine…" value={f.details} onChange={(e) => set("details")(e.target.value)} />
      </div>
      <CountryCategory country={f.country} category={f.category} onCountry={set("country")} onCategory={set("category")} />
      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label className="label-text" htmlFor="price">Target shelf price (MRP) <span className="font-normal text-muted">(optional)</span></label>
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted">{sym}</span>
            <input id="price" inputMode="decimal" className="field !pl-12" placeholder="we'll suggest one" value={f.targetPrice} onChange={(e) => set("targetPrice")(e.target.value.replace(/[^\d.]/g, ""))} />
          </div>
        </div>
        <div>
          <label className="label-text" htmlFor="budget">Launch budget <span className="font-normal text-muted">(optional)</span></label>
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted">{sym}</span>
            <input id="budget" inputMode="decimal" className="field !pl-12" placeholder={f.country === "IN" ? "e.g. 500000" : "e.g. 7500"} value={f.budget} onChange={(e) => set("budget")(e.target.value.replace(/[^\d.]/g, ""))} />
          </div>
        </div>
      </div>
      <FormError error={error} />
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-2">
        <button className="btn btn-ink btn-lg" disabled={busy}>{busy ? "Briefing your departments…" : "Generate my brand kit →"}</button>
        <span className="text-xs text-muted">Free. No signup until you want to save it.</span>
      </div>
    </form>
  );
}
