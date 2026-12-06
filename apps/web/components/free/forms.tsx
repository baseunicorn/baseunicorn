"use client";
import { CATEGORIES, COUNTRIES } from "@baseunicorn/core/catalog";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { track } from "../analytics";
import { CountryCategory, FormError } from "../form-bits";

async function post(path: string, body: unknown): Promise<{ slug?: string; error?: string; marketplace?: boolean }> {
  const res = await fetch(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) return { error: j.issues?.[0]?.message ?? j.error ?? "Something went wrong. Try again.", marketplace: j.marketplace };
  return { slug: j.slug };
}

function useRun(kind: string, path: string) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const run = async (body: Record<string, unknown>) => {
    setBusy(true);
    setError(null);
    track(kind === "audit" ? "audit_started" : "tool_run", { kind, country: body.country, category: body.category });
    const r = await post(path, body);
    if (!r.slug) {
      setError(r.error ?? "Something went wrong.");
      setBusy(false);
      return r;
    }
    router.push(`/r/${r.slug}`);
    return r;
  };
  return { busy, error, run, setError };
}

export function NamesForm({ initial }: { initial?: { idea?: string; country?: string; category?: string } }) {
  const [f, setF] = useState({ idea: initial?.idea ?? "", country: initial?.country ?? "IN", category: initial?.category ?? "supplements" });
  const { busy, error, run } = useRun("names", "/api/tools/names");
  return (
    <form className="space-y-5" onSubmit={(e) => (e.preventDefault(), run(f))}>
      <div>
        <label className="label-text" htmlFor="idea">What are you selling?</label>
        <input id="idea" className="field !h-12 !text-base" required minLength={3} maxLength={280} placeholder="e.g. Protein coffee for gym-goers" value={f.idea} onChange={(e) => setF({ ...f, idea: e.target.value })} />
      </div>
      <CountryCategory country={f.country} category={f.category} onCountry={(country) => setF({ ...f, country })} onCategory={(category) => setF({ ...f, category })} />
      <FormError error={error} />
      <button className="btn btn-lg btn-primary w-full sm:w-auto" disabled={busy}>{busy ? "Thinking of names…" : "Get 12 name ideas"}</button>
    </form>
  );
}

const CTA = { domain: ["Check domains", "Checking registries…"], trademark: ["Run knockout search", "Searching…"], identity: ["Make my identity", "Picking colours and fonts…"] } as const;

/** One brand-name field (+ country/category) for the domain, trademark and identity tools. */
export function NameToolForm({ kind, initial, fixedCountry }: { kind: "domain" | "trademark" | "identity"; initial?: { name?: string; country?: string; category?: string }; fixedCountry?: string }) {
  const [f, setF] = useState({ name: initial?.name ?? "", country: fixedCountry ?? initial?.country ?? "IN", category: initial?.category ?? "supplements" });
  const { busy, error, run } = useRun(kind, `/api/tools/${kind}`);
  const needsCategory = kind !== "domain";
  return (
    <form className="space-y-5" onSubmit={(e) => (e.preventDefault(), run(f))}>
      <div>
        <label className="label-text" htmlFor="name">Brand name</label>
        <input id="name" className="field !h-12 !text-base" required minLength={2} maxLength={40} placeholder="e.g. Lumora" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
      </div>
      {needsCategory && !fixedCountry ? (
        <CountryCategory country={f.country} category={f.category} onCountry={(country) => setF({ ...f, country })} onCategory={(category) => setF({ ...f, category })} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {!fixedCountry && (
            <div>
              <label className="label-text" htmlFor="country">Country you&apos;ll sell in</label>
              <select id="country" className="field" value={f.country} onChange={(e) => setF({ ...f, country: e.target.value })}>
                {COUNTRIES.map((c) => <option key={c.code} value={c.code}>{c.flag} {c.name}</option>)}
              </select>
            </div>
          )}
          {needsCategory && (
            <div>
              <label className="label-text" htmlFor="category">Category</label>
              <select id="category" className="field" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>
                {CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.emoji} {c.name}</option>)}
              </select>
            </div>
          )}
        </div>
      )}
      <FormError error={error} />
      <button className="btn btn-lg btn-primary w-full sm:w-auto" disabled={busy}>{busy ? CTA[kind][1] : CTA[kind][0]}</button>
    </form>
  );
}

const num = (s: string) => (s.trim() === "" ? undefined : Number(s.replace(/[^\d.]/g, "")));

export function AuditForm({ initial }: { initial?: { url?: string; country?: string; category?: string } }) {
  const [mode, setMode] = useState<"store" | "amazon">("store");
  const [f, setF] = useState({ url: initial?.url ?? "", country: initial?.country ?? "IN", category: initial?.category ?? "supplements" });
  const [a, setA] = useState({ asin: "", title: "", bullets: "", description: "", price: "", mrp: "", rating: "", reviewCount: "", imageCount: "" });
  const { busy, error, run } = useRun("audit", "/api/audit");
  const [hint, setHint] = useState(false);
  return (
    <form
      className="space-y-5"
      onSubmit={async (e) => {
        e.preventDefault();
        const base = { country: f.country, category: f.category };
        if (mode === "store") {
          const r = await run({ ...base, url: f.url });
          if (r.marketplace) setHint(true);
          return;
        }
        await run({
          ...base,
          amazon: {
            asin: a.asin || undefined,
            title: a.title,
            bullets: a.bullets.split(/\n+/).map((b) => b.replace(/^[•\-*\s]+/, "").trim()).filter(Boolean).slice(0, 10),
            description: a.description,
            price: num(a.price) ?? 0,
            mrp: num(a.mrp),
            rating: num(a.rating),
            reviewCount: num(a.reviewCount),
            imageCount: num(a.imageCount),
          },
        });
      }}
    >
      <div className="flex flex-wrap gap-2" role="tablist">
        <button type="button" role="tab" aria-selected={mode === "store"} className="tab" onClick={() => setMode("store")}>My store (Shopify / website)</button>
        <button type="button" role="tab" aria-selected={mode === "amazon"} className="tab" onClick={() => setMode("amazon")}>Amazon listing</button>
      </div>
      {mode === "store" ? (
        <div>
          <label className="label-text" htmlFor="url">Store address</label>
          <input id="url" className="field !h-12 !text-base" required placeholder="yourbrand.com" value={f.url} onChange={(e) => setF({ ...f, url: e.target.value })} />
          <p className="hint">We read only public pages your robots.txt allows: the product feed and the home page. Nothing is stored except the result.</p>
          {hint && (
            <p className="mt-2 text-sm">
              Marketplaces don&apos;t allow automated reading.{" "}
              <button type="button" className="underline" onClick={() => setMode("amazon")}>Paste your Amazon listing instead</button>.
            </p>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-sm text-muted">We never fetch Amazon pages (their terms don&apos;t allow it). Copy these from your listing or Seller Central.</p>
          <div className="grid gap-4 sm:grid-cols-[1fr_180px]">
            <div><label className="label-text" htmlFor="a-title">Title</label><input id="a-title" required className="field" value={a.title} onChange={(e) => setA({ ...a, title: e.target.value })} /></div>
            <div><label className="label-text" htmlFor="a-asin">ASIN <span className="font-normal text-muted">(optional)</span></label><input id="a-asin" className="field" value={a.asin} onChange={(e) => setA({ ...a, asin: e.target.value })} /></div>
          </div>
          <div><label className="label-text" htmlFor="a-bullets">Bullet points <span className="font-normal text-muted">(one per line)</span></label><textarea id="a-bullets" className="field min-h-28" value={a.bullets} onChange={(e) => setA({ ...a, bullets: e.target.value })} /></div>
          <div><label className="label-text" htmlFor="a-desc">Description <span className="font-normal text-muted">(optional)</span></label><textarea id="a-desc" className="field min-h-20" value={a.description} onChange={(e) => setA({ ...a, description: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
            {([["price", "Price", true], ["mrp", "MRP / list price", false], ["rating", "Rating (★)", false], ["reviewCount", "Reviews", false], ["imageCount", "Images", false]] as const).map(([k, label, req]) => (
              <div key={k}><label className="label-text" htmlFor={`a-${k}`}>{label}</label><input id={`a-${k}`} inputMode="decimal" required={req} className="field" value={a[k]} onChange={(e) => setA({ ...a, [k]: e.target.value })} /></div>
            ))}
          </div>
        </div>
      )}
      <CountryCategory country={f.country} category={f.category} onCountry={(country) => setF({ ...f, country })} onCategory={(category) => setF({ ...f, category })} />
      <FormError error={error} />
      <button className="btn btn-lg btn-primary w-full sm:w-auto" disabled={busy}>{busy ? "Auditing (up to a minute)…" : "Audit my store"}</button>
    </form>
  );
}
