"use client";
import { useState } from "react";
import { BrandIcon, GenericIcon } from "./brand-logo";

const CopyIcon = ({ done }: { done: boolean }) =>
  done ? (
    <svg viewBox="0 0 18 18" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden><path d="M3.5 9.5l3.5 3.5 7.5-8" /></svg>
  ) : (
    <svg viewBox="0 0 18 18" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden><rect x="5.5" y="5.5" width="9" height="9" rx="2" /><path d="M3.5 12.5v-7a2 2 0 0 1 2-2h7" /></svg>
  );

/** Terminal-style command with a copy button. `tone`/`dark` are accepted for older callers. */
export function CopyCommand({ command, label, agents = true }: { command: string; tone?: "blue" | "light"; label?: string; agents?: boolean; dark?: boolean }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex w-full min-w-0 flex-col items-start gap-3">
      {label && <p className="eyebrow text-muted">{label}</p>}
      <div className="flex w-fit max-w-full items-stretch overflow-hidden rounded-[10px] border border-line bg-paper-2 shadow-[inset_0_1px_2px_rgba(20,19,15,0.03)] transition-colors hover:border-line-strong">
        <div className="flex h-11 min-w-0 items-center gap-2.5 pl-4 pr-3 label text-[13px] text-ink">
          <span className="select-none text-accent">$</span>
          <span className="truncate">{command}</span>
        </div>
        <button
          type="button"
          aria-label={copied ? "Copied" : "Copy command"}
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(command);
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            } catch {}
          }}
          className={`flex w-11 shrink-0 items-center justify-center border-l border-line transition-colors ${copied ? "bg-accent-2-soft text-accent-2" : "bg-white text-ink-2 hover:bg-paper-3 hover:text-ink"}`}
        >
          <CopyIcon done={copied} />
        </button>
      </div>
      {agents && (
        <ul className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-ink-2">
          <li className="label text-[11px] uppercase tracking-[0.1em] text-muted">Works with</li>
          <li className="flex items-center gap-1.5"><BrandIcon slug="claude" className="h-3.5 w-3.5 text-[#d97757]" />Claude Code</li>
          <li className="flex items-center gap-1.5"><GenericIcon name="terminal" className="h-3.5 w-3.5" />Codex</li>
          <li className="flex items-center gap-1.5"><BrandIcon slug="googlegemini" className="h-3.5 w-3.5 text-[#4f7cf0]" />Gemini CLI</li>
        </ul>
      )}
    </div>
  );
}
