"use client";
import { useState } from "react";
import { BrandIcon, GenericIcon } from "./brand-logo";

const CopyIcon = ({ done }: { done: boolean }) =>
  done ? (
    <svg viewBox="0 0 18 18" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden><path d="M3.5 9.5l3.5 3.5 7.5-8" /></svg>
  ) : (
    <svg viewBox="0 0 18 18" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden><rect x="5.5" y="5.5" width="9" height="9" rx="2" /><path d="M3.5 12.5v-7a2 2 0 0 1 2-2h7" /></svg>
  );

/** Command box: dark glass (tone="blue") or light grey on white (tone="light"). */
export function CopyCommand({ command, tone = "blue", label, agents = true, dark }: { command: string; tone?: "blue" | "light"; label?: string; agents?: boolean; dark?: boolean }) {
  const t = dark === false ? "light" : tone;
  const [copied, setCopied] = useState(false);
  const blue = t === "blue";
  return (
    <div className="flex w-full min-w-0 flex-col items-start gap-4">
      {label && <p className={`label text-xs uppercase tracking-[0.12em] ${blue ? "text-white/45" : "text-ink/60"}`}>{label}</p>}
      <div className={`group flex w-fit max-w-full items-stretch overflow-hidden rounded-xl border transition-shadow duration-300 ${blue ? "border-white/12 bg-white/[0.04] backdrop-blur-md hover:shadow-[0_0_40px_-10px_rgba(139,123,255,0.6)]" : "border-line bg-paper-2"}`}>
        <div className={`flex min-w-0 h-12 items-center gap-2.5 pl-4 pr-3 label text-sm ${blue ? "text-white" : "text-ink"}`}>
          <span className={blue ? "text-accent-2" : "opacity-50"}>$</span>
          <span className="truncate font-medium">{command}</span>
        </div>
        <button
          type="button"
          aria-label="Copy command"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(command);
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            } catch {}
          }}
          className={`m-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg transition-colors ${blue ? "bg-white/10 text-white hover:bg-white/20" : "bg-white/10 text-white hover:bg-white/20"} ${copied ? "!bg-accent-2 !text-ink" : ""}`}
        >
          <CopyIcon done={copied} />
        </button>
      </div>
      {agents && (
        <ul className={`flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px] font-medium ${blue ? "text-white/60" : "text-ink/70"}`}>
          <li className={`label text-xs ${blue ? "text-white/35" : "text-ink/40"}`}>Works with</li>
          <li className="flex items-center gap-2"><BrandIcon slug="claude" className="h-4 w-4" />Claude Code</li>
          <li className="flex items-center gap-2"><GenericIcon name="terminal" className="h-4 w-4" />Codex</li>
          <li className="flex items-center gap-2"><BrandIcon slug="googlegemini" className="h-4 w-4" />Gemini CLI</li>
        </ul>
      )}
    </div>
  );
}
