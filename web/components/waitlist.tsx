"use client";
import { useState } from "react";
import { track } from "./analytics";

export function WaitlistForm({ plan, currency, onDone }: { plan: "starter" | "growth" | "scale"; currency: "INR" | "USD"; onDone?: () => void }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "ok" | "err">("idle");
  const [msg, setMsg] = useState("");
  if (state === "ok")
    return <div className="flex h-11 items-center justify-center gap-2 rounded-xl border border-mint/30 bg-mint-soft text-sm font-semibold"><span className="stamp text-mint !text-[10px]">on the list</span>We&apos;ll email you</div>;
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
          track("waitlist_join", { plan, currency });
          onDone?.();
        } else {
          setState("err");
          setMsg(j.issues?.[0]?.message ?? j.error ?? "Something went wrong");
        }
      }}
    >
      <div className="flex">
        <input type="email" required autoFocus placeholder="you@brand.com" value={email} onChange={(e) => setEmail(e.target.value)} className="field min-w-0 flex-1" aria-label="Email" />
        <button className="btn btn-ink shrink-0 !px-4" disabled={state === "busy"}>{state === "busy" ? "…" : "Join"}</button>
      </div>
      {state === "err" && <p className="text-xs text-rose" role="alert">{msg}</p>}
    </form>
  );
}
