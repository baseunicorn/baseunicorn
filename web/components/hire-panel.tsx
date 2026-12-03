"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CLONE_COMMAND, hireCommand } from "@/lib/commands";
import { CopyCommand } from "./copy-command";
import { PixelField } from "./pixels";

export function HirePanel({ brandId, brandName, status, companyId, log, paperclip }: { brandId: string; brandName: string; status: string; companyId: string | null; log: string | null; paperclip: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(log);
  return (
    <div className="relative isolate overflow-hidden bg-blue p-6 text-white">
      <PixelField seed={44} crown={false} />
      {companyId ? (
        <div className="space-y-4">
          <p className="label text-sm text-white">✓ Company hired</p>
          <p className="text-sm">Your company is live in Paperclip. The Brand CEO has its kickoff task.</p>
          <p className="label text-xs text-white/60">company id: {companyId}</p>
        </div>
      ) : (
        <div className="space-y-4">
          <p className="label text-sm text-white/60">HIRE YOUR COMPANY</p>
          <h3 className="display text-[26px] leading-[1.1]">12 teams. 34 agents. One import.</h3>
          <p className="text-sm text-white/75">Creates a Paperclip company named <b>{brandName}</b> and assigns the Brand CEO the 30-day launch plan.</p>
          {paperclip ? (
            <button
              className="btn btn-white"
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
            <div className="space-y-4">
              <p className="text-xs text-white/60">This deployment isn&apos;t connected to Paperclip. Run it yourself:</p>
              <CopyCommand agents={false} command="npx paperclipai onboard --yes" />
              <CopyCommand agents={false} command={CLONE_COMMAND} />
              <CopyCommand agents={false} command={hireCommand(brandName)} />
            </div>
          )}
          {err && <p className="bg-white px-3 py-2 text-sm text-rose">{err}</p>}
        </div>
      )}
    </div>
  );
}
