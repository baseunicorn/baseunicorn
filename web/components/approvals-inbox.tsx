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

  if (!items) return <div className="h-40 animate-pulse bg-paper-3" />;
  const pending = items.filter((i) => i.status === "pending");
  const decided = items.filter((i) => i.status !== "pending");
  return (
    <div className="space-y-3">
      {pending.length === 0 && <p className="border border-dashed border-line p-5 text-sm text-ink/60">Inbox zero. Your departments are working.</p>}
      {pending.map((a) => (
        <article key={a.id} className="relative overflow-hidden border border-line bg-white p-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="chip !bg-ink !text-white">{a.team}</span>
            {a.detail?.week && <span className="label text-xs text-ink/50">week {a.detail.week} · {a.detail.theme}</span>}
          </div>
          <p className="mt-3 pr-24 display text-[17px] leading-[1.35] text-ink text-pretty">{a.title}</p>
          <div className="mt-4 flex gap-2">
            <button onClick={() => decide(a.id, "approved")} disabled={!!stamp[a.id]} className="btn btn-ink btn-sm">Approve</button>
            <button onClick={() => decide(a.id, "rejected")} disabled={!!stamp[a.id]} className="btn btn-sm border border-line hover:border-ink">Decline</button>
          </div>
          {stamp[a.id] && <span className={`stamp animate-stamp absolute right-5 top-1/2 -translate-y-1/2 bg-white ${stamp[a.id] === "approved" ? "text-mint" : "text-rose"}`}>{stamp[a.id]}</span>}
        </article>
      ))}
      {decided.length > 0 && (
        <details className="border border-line bg-paper-2">
          <summary className="cursor-pointer px-5 py-3 label text-sm text-ink/60">{decided.length} decided</summary>
          <ul>
            {decided.map((a) => (
              <li key={a.id} className="flex justify-between gap-3 border-t border-line bg-white px-5 py-3 text-sm">
                <span className="text-ink/60">{a.title}</span>
                <span className={`label text-xs ${a.status === "approved" ? "text-mint" : "text-rose"}`}>{a.status}</span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
