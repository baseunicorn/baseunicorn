"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CopyCommand } from "./copy-command";

export function HirePanel({ brandId, brandName, status, companyId, log, paperclip }: { brandId: string; brandName: string; status: string; companyId: string | null; log: string | null; paperclip: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(log);
  if (companyId)
    return (
      <div className="rounded-2xl bg-ink text-paper p-6">
        <span className="stamp text-mint">hired</span>
        <p className="mt-4">Your company is live in Paperclip. The Brand CEO has its kickoff task.</p>
        <p className="mt-1 font-mono text-xs text-muted-dark">company id: {companyId}</p>
      </div>
    );
  return (
    <div className="rounded-2xl bg-ink text-paper p-6 space-y-4">
      <div className="eyebrow text-saffron">Hire your company</div>
      <p className="text-paper/80 text-sm">Creates a Paperclip company with 12 departments and 34 agents, named <b>{brandName}</b>, and assigns the Brand CEO the 30-day launch plan.</p>
      {paperclip ? (
        <button
          className="btn btn-saffron"
          disabled={busy || status === "hiring"}
          onClick={async () => {
            setBusy(true);
            setErr(null);
            const r = await fetch(`/api/brands/${brandId}/hire`, { method: "POST" });
            const j = await r.json().catch(() => ({}));
            setBusy(false);
            if (!r.ok) setErr(j.error ?? "Import failed");
            router.refresh();
          }}
        >
          {busy ? "Importing 34 agents…" : "Hire now →"}
        </button>
      ) : (
        <div className="space-y-3">
          <p className="text-xs text-muted-dark">This deployment isn&apos;t connected to Paperclip. Run it yourself:</p>
          <CopyCommand command="npx paperclipai onboard --yes" />
          <CopyCommand command={`npx paperclipai company import vr24242/mogulos/company --target new --new-company-name "${brandName.replace(/"/g, "")}" --yes`} />
        </div>
      )}
      {err && <p className="text-sm text-rose bg-rose-soft rounded-lg px-3 py-2">{err}</p>}
    </div>
  );
}
