"use client";
import { useState } from "react";
import type { WaitlistProfile } from "@baseunicorn/core/schemas";
import { track } from "../analytics";

/**
 * Early access for live brands: email plus three optional one-tap questions. The answers decide invite
 * order, following the connector order (DECISIONS, Marketing site v2). Stored on Waitlist.profile.
 */
const ORDERS: [NonNullable<WaitlistProfile["orders"]>, string][] = [["lt1k", "Under 1,000"], ["1k-5k", "1,000–5,000"], ["5k-20k", "5,000–20,000"], ["20k+", "20,000+"]];
const TOOLS: [NonNullable<WaitlistProfile["tools"]>[number], string][] = [["shiprocket", "Shiprocket"], ["razorpay", "Razorpay"], ["zoho_books", "Zoho Books"], ["meta_ads", "Meta Ads"], ["other", "Something else"]];
const COD: [NonNullable<WaitlistProfile["cod"]>, string][] = [["lt25", "Under 25%"], ["25-50", "25–50%"], ["gt50", "Over 50%"]];

function Choice({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className={`h-10 rounded-full border px-4 text-sm font-medium transition-colors ${on ? "border-ink bg-ink text-white" : "border-line bg-white text-ink hover:border-ink"}`}>
      {children}
    </button>
  );
}

export function EarlyAccess({ source }: { source: string }) {
  const [email, setEmail] = useState("");
  const [p, setP] = useState<WaitlistProfile>({});
  const [state, setState] = useState<"idle" | "busy" | "ok" | "err">("idle");
  const [msg, setMsg] = useState("");

  if (state === "ok")
    return (
      <div className="rounded-3xl bg-white p-6 text-ink sm:p-8">
        <p className="display text-[28px]">You&apos;re on the list.</p>
        <p className="mt-2 text-base text-ink/70">We invite brands in small groups, in the order their tools are ready. We&apos;ll email you.</p>
      </div>
    );

  const toggleTool = (t: NonNullable<WaitlistProfile["tools"]>[number]) =>
    setP((x) => {
      const cur = x.tools ?? [];
      return { ...x, tools: cur.includes(t) ? cur.filter((y) => y !== t) : [...cur, t] };
    });

  return (
    <form
      className="rounded-3xl bg-white p-6 text-left text-ink shadow-[0_40px_100px_-30px_rgba(61,220,151,.35)] sm:p-8"
      onSubmit={async (e) => {
        e.preventDefault();
        setState("busy");
        const profile = { ...p, tools: p.tools?.length ? p.tools : undefined };
        const res = await fetch("/api/waitlist", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email, plan: "ops", currency: "INR", profile }) });
        const j = await res.json().catch(() => ({}));
        if (res.ok) {
          setState("ok");
          track("waitlist_join", { plan: "ops", source, orders: p.orders, cod: p.cod, tools: p.tools?.join(",") });
        } else {
          setState("err");
          setMsg(j.issues?.[0]?.message ?? j.error ?? "Something went wrong. Try again.");
        }
      }}
    >
      <fieldset>
        <legend className="text-base font-semibold">Orders a month</legend>
        <div className="mt-3 flex flex-wrap gap-2">{ORDERS.map(([v, l]) => <Choice key={v} on={p.orders === v} onClick={() => setP((x) => ({ ...x, orders: x.orders === v ? undefined : v }))}>{l}</Choice>)}</div>
      </fieldset>
      <fieldset className="mt-6">
        <legend className="text-base font-semibold">Besides Shopify, you use</legend>
        <div className="mt-3 flex flex-wrap gap-2">{TOOLS.map(([v, l]) => <Choice key={v} on={!!p.tools?.includes(v)} onClick={() => toggleTool(v)}>{l}</Choice>)}</div>
      </fieldset>
      <fieldset className="mt-6">
        <legend className="text-base font-semibold">Share of orders paid by COD</legend>
        <div className="mt-3 flex flex-wrap gap-2">{COD.map(([v, l]) => <Choice key={v} on={p.cod === v} onClick={() => setP((x) => ({ ...x, cod: x.cod === v ? undefined : v }))}>{l}</Choice>)}</div>
      </fieldset>
      <label className="mt-8 block text-base font-semibold" htmlFor={`ea-${source}`}>Work email</label>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <input id={`ea-${source}`} type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@yourbrand.com" className="field h-12 flex-1" />
        <button type="submit" disabled={state === "busy"} className="btn btn-lg bg-blue text-white hover:bg-blue-deep">{state === "busy" ? "Sending…" : "Get early access"}</button>
      </div>
      {state === "err" && <p role="alert" className="mt-3 text-sm text-rose">{msg}</p>}
      <p className="mt-4 text-sm text-ink/70">The questions are optional. No card. We only email you about early access.</p>
    </form>
  );
}
