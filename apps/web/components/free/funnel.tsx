"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { track } from "../analytics";

type Kind = "names" | "domain" | "trademark" | "identity" | "audit";

/** Fires once when a result page opens. */
export function TrackView({ kind, slug }: { kind: Kind; slug: string }) {
  useEffect(() => {
    track("tool_result_view", { kind, slug });
    if (kind === "audit") track("audit_completed", { slug });
  }, [kind, slug]);
  return null;
}

/** A link that records the funnel step it moves the visitor to. */
export function FunnelLink({ href, from, to, className, children }: { href: string; from: Kind | "tools"; to: string; className?: string; children: React.ReactNode }) {
  return (
    <Link href={href} className={className} onClick={() => track(to === "connect_store" ? "connect_store_click" : "funnel_next", { from, to })}>
      {children}
    </Link>
  );
}

export function ShareBar({ path, kind }: { path: string; kind: Kind }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="btn btn-sm btn-ghost"
      onClick={async () => {
        const url = `${window.location.origin}${path}`;
        try {
          if (navigator.share && /Mobi/i.test(navigator.userAgent)) await navigator.share({ url, title: document.title });
          else await navigator.clipboard.writeText(url);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
          track("tool_shared", { kind });
        } catch {
          /* cancelled */
        }
      }}
    >
      {copied ? "Link copied" : "Share result"}
    </button>
  );
}

/** "Save this — free account": email capture into Lead. */
export function SaveResult({ slug, kind }: { slug: string; kind: Kind }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [error, setError] = useState<string | null>(null);
  if (state === "done")
    return (
      <div className="border border-line bg-mint-soft px-5 py-4 text-sm">
        <span className="stamp text-mint">Saved</span> We&apos;ll email you this result and a link to your free account. No spam.
      </div>
    );
  return (
    <form
      className="border border-line bg-white p-5"
      onSubmit={async (e) => {
        e.preventDefault();
        setState("busy");
        setError(null);
        const utm = Object.fromEntries([...new URLSearchParams(window.location.search)].filter(([k]) => k.startsWith("utm_")));
        const res = await fetch("/api/tools/lead", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email, source: `tool:${kind}`, slug, utm }) });
        const j = await res.json().catch(() => ({}));
        if (!res.ok) {
          setError(j.issues?.[0]?.message ?? j.error ?? "Couldn't save. Try again.");
          setState("idle");
          return;
        }
        track("tool_saved", { kind });
        setState("done");
      }}
    >
      <p className="display text-[18px] text-ink">Save this. Free account.</p>
      <p className="mt-1 text-sm text-muted">Keep your results in one place and pick up where you left off.</p>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <label className="sr-only" htmlFor={`save-${slug.slice(0, 8)}`}>Email</label>
        <input id={`save-${slug.slice(0, 8)}`} type="email" required className="field" placeholder="you@brand.com" value={email} onChange={(e) => setEmail(e.target.value)} />
        <button className="btn btn-ink shrink-0" disabled={state === "busy"}>{state === "busy" ? "Saving…" : "Save free"}</button>
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-rose">{error}</p>}
    </form>
  );
}
