"use client";
import { ArrowRight, Check } from "lucide-react";
import { useState } from "react";
import { track } from "../analytics";

/** Ramp-style hero action: one email box. The fuller three-tap form is at the bottom of the page. */
export function HeroEmail({ source, align = "center", tone = "light" }: { source: string; align?: "center" | "left"; tone?: "light" | "brand" | "forest" }) {
  const mx = align === "center" ? "mx-auto" : "";
  const onBrand = tone === "brand" || tone === "forest";
  const forest = tone === "forest";
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "ok" | "err">("idle");
  const [msg, setMsg] = useState("");
  if (state === "ok")
    return (
      <div className={`${mx} flex max-w-[520px] items-center gap-2.5 rounded-[12px] bg-brand-soft px-4 py-3.5 text-[15px] text-fg`} role="status">
        <Check className="size-4 text-brand" strokeWidth={2.5} /> You&apos;re on the list. <a href="#early-access" className="font-semibold text-brand underline underline-offset-2">Tell us about your store</a>
      </div>
    );
  return (
    <form
      className={`${mx} flex max-w-[520px] flex-col gap-2 sm:flex-row`}
      onSubmit={async (e) => {
        e.preventDefault();
        setState("busy");
        const res = await fetch("/api/waitlist", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email, plan: "ops", currency: "INR" }) });
        const j = await res.json().catch(() => ({}));
        if (res.ok) { setState("ok"); track("waitlist_join", { plan: "ops", source }); }
        else { setState("err"); setMsg(j.issues?.[0]?.message ?? j.error ?? "Something went wrong. Try again."); }
      }}
    >
      <label htmlFor={`he-${source}`} className="sr-only">Work email</label>
      <input id={`he-${source}`} type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="What's your work email?" className={`h-12 w-full rounded-[10px] border bg-white px-4 text-[15px] text-fg outline-none transition-colors placeholder:text-fg-2/80 focus:border-fg sm:flex-1 ${onBrand ? "border-transparent" : "border-hair"}`} />
      <button type="submit" disabled={state === "busy"} className={`btn btn-arrow h-12 px-5 text-[15px] ${forest ? "btn-signal" : onBrand ? "bg-fg text-white hover:bg-black" : "bg-brand text-white shadow-[0_1px_2px_rgba(0,0,0,.15),inset_0_1px_0_rgba(255,255,255,.12)] hover:bg-blue-deep hover:shadow-[0_8px_20px_-8px_rgba(0,119,75,.7)]"}`}>{state === "busy" ? "Sending…" : <>Get early access <ArrowRight aria-hidden className="size-4" /></>}</button>
      {state === "err" && <p role="alert" className={`text-sm sm:basis-full ${onBrand ? "text-white" : "text-rose"}`}>{msg}</p>}
    </form>
  );
}
