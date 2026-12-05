"use client";
import { CATEGORIES, COUNTRIES } from "@baseunicorn/core/catalog";

export function CountryCategory({ country, category, onCountry, onCategory }: { country: string; category: string; onCountry: (v: string) => void; onCategory: (v: string) => void }) {
  return (
    <div className="grid sm:grid-cols-2 gap-4">
      <div>
        <label className="label-text" htmlFor="country">Country you&apos;ll sell in</label>
        <select id="country" className="field" value={country} onChange={(e) => onCountry(e.target.value)}>
          {COUNTRIES.map((c) => <option key={c.code} value={c.code}>{c.flag} {c.name}</option>)}
        </select>
      </div>
      <div>
        <label className="label-text" htmlFor="category">Category</label>
        <select id="category" className="field" value={category} onChange={(e) => onCategory(e.target.value)}>
          {CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.emoji} {c.name}</option>)}
        </select>
      </div>
    </div>
  );
}

export function FormError({ error }: { error: string | null }) {
  if (!error) return null;
  return <p role="alert" className="rounded-[10px] bg-rose-soft px-4 py-3 text-sm text-rose">{error}</p>;
}

export async function submitKit(body: unknown): Promise<{ id?: string; error?: string }> {
  const res = await fetch("/api/kits", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) return { error: j.issues?.[0]?.message ?? j.error ?? "Something went wrong. Try again." };
  return { id: j.id };
}

export const symbolFor = (code: string) => COUNTRIES.find((c) => c.code === code)?.symbol ?? "$";
