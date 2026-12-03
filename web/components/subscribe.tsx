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
      <div className="flex h-[50px]">
        <input id="footer-subscribe" type="email" required placeholder={state === "ok" ? "You're on the list ✓" : "Email Address"} autoComplete="email" value={state === "ok" ? "" : email} onChange={(e) => setEmail(e.target.value)} disabled={state === "ok"} className="min-w-0 flex-1 rounded-l-xl border border-white/10 bg-white/[0.04] px-4 label text-sm text-white outline-none placeholder:text-white/40 focus:border-accent/70" />
        <button type="submit" aria-label="Subscribe" disabled={state === "busy" || state === "ok"} className="flex w-[50px] shrink-0 items-center justify-center rounded-r-xl bg-white text-void hover:bg-white/90 disabled:opacity-60">
          <svg viewBox="0 0 20 20" className="h-5 w-5" fill="currentColor" aria-hidden><path d="M2.5 9.2 17 3l-4.7 14.4-3.1-5.6-6.7-2.6Zm6.8 2.4 1.9 3.4 3-9.3-4.9 5.9Zm-.9-1L13.6 5 5.6 8.4l2.8 1.2Z" /></svg>
        </button>
      </div>
      {state === "err" && <p className="mt-2 text-xs text-white/70" role="alert">{msg}</p>}
    </form>
  );
}
