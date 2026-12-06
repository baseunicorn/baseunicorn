"use client";
import { useState } from "react";
import { track } from "./analytics";

/**
 * Email capture over /api/waitlist. `plan` is the waitlist bucket the API accepts: a paid plan, or
 * "updates" for build notes, "ops" for workflow early access. `source` only goes to analytics.
 */
export function WaitlistForm({ plan, currency, onDone, autoFocus = true, cta = "Join", done = "You\u2019re on the list. We\u2019ll email you.", source }: { plan: "starter" | "growth" | "scale" | "updates"; currency: "INR" | "USD"; onDone?: () => void; autoFocus?: boolean; cta?: string; done?: string; source?: string }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "ok" | "err">("idle");
  const [msg, setMsg] = useState("");
  if (state === "ok")
    return <div className="flex min-h-11 items-center justify-center gap-2 rounded-[10px] bg-brand-soft px-3 text-center text-sm font-semibold text-fg"><span className="text-brand">✓</span>{done}</div>;
  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={async (e) => {
        e.preventDefault();
        setState("busy");
        const res = await fetch("/api/waitlist", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email, plan, currency }) });
        const j = await res.json().catch(() => ({}));
        if (res.ok) {
          setState("ok");
          track("waitlist_join", { plan, currency, source });
          onDone?.();
        } else {
          setState("err");
          setMsg(j.issues?.[0]?.message ?? j.error ?? "Something went wrong");
        }
      }}
    >
      <div className="flex gap-2">
        <input type="email" required autoFocus={autoFocus} placeholder="you@brand.com" value={email} onChange={(e) => setEmail(e.target.value)} className="field min-w-0 flex-1" aria-label="Email" />
        <button className="btn btn-primary shrink-0 !px-4" disabled={state === "busy"}>{state === "busy" ? "…" : cta}</button>
      </div>
      {state === "err" && <p className="text-xs text-rose" role="alert">{msg}</p>}
    </form>
  );
}
