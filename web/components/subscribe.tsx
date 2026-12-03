"use client";
import { useState } from "react";

export function Subscribe() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "ok" | "err">("idle");
  const [msg, setMsg] = useState("");
  return (
    <form
      className="w-full max-w-[338px]"
      onSubmit={async (e) => {
        e.preventDefault();
        setState("busy");
        const r = await fetch("/api/waitlist", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email, plan: "updates", currency: "INR" }) });
        const j = await r.json().catch(() => ({}));
        if (r.ok) setState("ok");
        else {
          setState("err");
          setMsg(j.issues?.[0]?.message ?? j.error ?? "Couldn't subscribe");
        }
      }}
    >
      <label htmlFor="footer-subscribe" className="sr-only">Email address</label>
      <div className="flex h-11">
        <input id="footer-subscribe" type="email" required placeholder={state === "ok" ? "You're on the list ✓" : "you@brand.com"} autoComplete="email" value={state === "ok" ? "" : email} onChange={(e) => setEmail(e.target.value)} disabled={state === "ok"} className="field !h-full min-w-0 flex-1 !rounded-r-none" />
        <button type="submit" aria-label="Subscribe" disabled={state === "busy" || state === "ok"} className="flex w-11 shrink-0 items-center justify-center rounded-r-[10px] bg-ink text-white transition-colors hover:bg-ink-3 disabled:opacity-60">
          <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden><path d="M3 8h10M9 4l4 4-4 4" /></svg>
        </button>
      </div>
      {state === "err" && <p className="mt-2 text-xs text-rose" role="alert">{msg}</p>}
    </form>
  );
}
