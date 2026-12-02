"use client";
import { useState } from "react";

const CopyIcon = ({ done }: { done: boolean }) =>
  done ? (
    <svg viewBox="0 0 18 18" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden><path d="M3.5 9.5l3.5 3.5 7.5-8" /></svg>
  ) : (
    <svg viewBox="0 0 18 18" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden><rect x="5.5" y="5.5" width="9" height="9" /><path d="M3.5 12.5v-9h9" /></svg>
  );

/** Command box: glass on blue (tone="blue") or light grey on white (tone="light"). */
export function CopyCommand({ command, tone = "blue", label, agents = true, dark }: { command: string; tone?: "blue" | "light"; label?: string; agents?: boolean; dark?: boolean }) {
  const t = dark === false ? "light" : tone;
  const [copied, setCopied] = useState(false);
  const blue = t === "blue";
  return (
    <div className="flex w-full min-w-0 flex-col items-start gap-4">
      {label && <p className={`text-sm font-medium tracking-[0.02em] ${blue ? "text-white" : "text-ink"}`}>{label}</p>}
      <div className={`flex w-fit max-w-full items-stretch border ${blue ? "border-white/20" : "border-line"}`}>
        <div className={`flex min-w-0 h-11 items-center gap-2 px-4 label text-sm ${blue ? "bg-white/10 text-white backdrop-blur-[1px]" : "bg-paper-2 text-ink"}`}>
          <span className="opacity-50">$</span>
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
          className={`flex h-11 w-11 shrink-0 items-center justify-center transition-colors ${blue ? "bg-white text-ink hover:bg-white/90" : "bg-ink text-white hover:bg-ink-3"}`}
        >
          <CopyIcon done={copied} />
        </button>
      </div>
      {agents && (
        <ul className={`flex flex-wrap items-center gap-6 text-xs font-medium ${blue ? "text-white" : "text-ink"}`}>
          {["Claude Code", "Codex", "Gemini CLI"].map((a, i) => (
            <li key={a} className="flex items-center gap-2">
              <span aria-hidden className={`inline-block h-3.5 w-3.5 ${i === 0 ? "[clip-path:polygon(50%_0,61%_39%,100%_50%,61%_61%,50%_100%,39%_61%,0_50%,39%_39%)]" : i === 1 ? "rounded-full border-[1.5px] border-current" : "rotate-45 border-[1.5px] border-current"} ${i === 0 ? "bg-current" : ""}`} />
              {a}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
