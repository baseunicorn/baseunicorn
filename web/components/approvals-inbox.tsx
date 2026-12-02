"use client";
import { useCallback, useEffect, useState } from "react";
import { track } from "./analytics";

type Approval = { id: string; title: string; team: string; status: string; detail: { week?: number; theme?: string } | null; decidedAt: string | null };

export function ApprovalsInbox({ brandId, live }: { brandId: string; live: boolean }) {
  const [items, setItems] = useState<Approval[] | null>(null);
  const [stamp, setStamp] = useState<Record<string, string>>({});
  const load = useCallback(async () => {
    const r = await fetch(`/api/brands/${brandId}/approvals`);
    if (r.ok) setItems((await r.json()).approvals);
  }, [brandId]);
  useEffect(() => {
    load();
    if (!live) return;
    const t = setInterval(load, 30_000); // mirror Paperclip approvals every 30 s
    return () => clearInterval(t);
  }, [load, live]);

  const decide = async (id: string, decision: "approved" | "rejected") => {
    setStamp((s) => ({ ...s, [id]: decision }));
    const r = await fetch(`/api/approvals/${id}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ decision }) });
    if (r.ok) {
      track("approval_decided", { decision });
      setTimeout(load, 700);
    } else setStamp((s) => ({ ...s, [id]: "" }));
  };

  if (!items) return <div className="h-40 rounded-2xl bg-paper-2 animate-pulse" />;
  const pending = items.filter((i) => i.status === "pending");
  const decided = items.filter((i) => i.status !== "pending");
  return (
    <div className="space-y-3">
      {pending.length === 0 && <p className="ledger p-5 text-muted">Inbox zero. Your departments are working.</p>}
      {pending.map((a) => (
        <article key={a.id} className="ledger p-5 relative overflow-hidden">
          <div className="flex flex-wrap items-center gap-2 font-mono text-[0.68rem] text-muted">
            <span className="chip">{a.team}</span>
            {a.detail?.week && <span>week {a.detail.week} · {a.detail.theme}</span>}
          </div>
          <p className="mt-2 font-medium text-pretty pr-24">{a.title}</p>
          <div className="mt-3 flex gap-2">
            <button onClick={() => decide(a.id, "approved")} disabled={!!stamp[a.id]} className="btn btn-ink !py-2 !px-4 text-sm">Approve</button>
            <button onClick={() => decide(a.id, "rejected")} disabled={!!stamp[a.id]} className="btn btn-ghost !py-2 !px-4 text-sm">Decline</button>
          </div>
          {stamp[a.id] && <span className={`stamp animate-stamp absolute right-5 top-1/2 -translate-y-1/2 text-lg ${stamp[a.id] === "approved" ? "text-mint" : "text-rose"}`}>{stamp[a.id]}</span>}
        </article>
      ))}
      {decided.length > 0 && (
        <details className="pt-2">
          <summary className="cursor-pointer font-mono text-xs text-muted">{decided.length} decided</summary>
          <ul className="mt-2 divide-y divide-dashed divide-line">
            {decided.map((a) => (
              <li key={a.id} className="py-2.5 flex justify-between gap-3 text-sm">
                <span className="text-muted">{a.title}</span>
                <span className={`font-mono text-xs ${a.status === "approved" ? "text-mint" : "text-rose"}`}>{a.status}</span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
