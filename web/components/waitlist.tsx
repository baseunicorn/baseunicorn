"use client";
import { useState } from "react";
import { track } from "./analytics";

export function WaitlistForm({ plan, currency, onDone }: { plan: "starter" | "growth" | "scale"; currency: "INR" | "USD"; onDone?: () => void }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "ok" | "err">("idle");
  const [msg, setMsg] = useState("");
  if (state === "ok")
    return (
      <div className="flex items-center gap-3">
        <span className="stamp animate-stamp text-mint">on the list</span>
        <span className="text-sm">We&apos;ll email you when billing opens.</span>
      </div>
    );
  return (
    <form
      className="flex flex-col sm:flex-row gap-2"
      onSubmit={async (e) => {
        e.preventDefault();
        setState("busy");
        const res = await fetch("/api/waitlist", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email, plan, currency }) });
        const j = await res.json().catch(() => ({}));
        if (res.ok) {
          setState("ok");
          track("waitlist_join", { plan, currency });
          onDone?.();
        } else {
          setState("err");
          setMsg(j.issues?.[0]?.message ?? j.error ?? "Something went wrong");
        }
      }}
    >
      <input type="email" required placeholder="you@brand.com" value={email} onChange={(e) => setEmail(e.target.value)} className="field !py-2.5 text-sm text-ink" aria-label="Email" />
      <button className="btn btn-saffron !py-2.5 text-sm" disabled={state === "busy"}>{state === "busy" ? "Joining…" : "Join waitlist"}</button>
      {state === "err" && <p className="text-xs text-rose sm:basis-full" role="alert">{msg}</p>}
    </form>
  );
}
