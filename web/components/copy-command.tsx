"use client";
import { useState } from "react";

export function CopyCommand({ command, dark = true, label }: { command: string; dark?: boolean; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="w-full max-w-full">
      {label && <div className={`eyebrow mb-2 ${dark ? "text-muted-dark" : "text-muted"}`}>{label}</div>}
      <div className={`flex items-stretch rounded-xl overflow-hidden border ${dark ? "border-line-dark bg-ink-2 text-paper" : "border-line bg-paper-2 text-ink"}`}>
        <code className="flex-1 min-w-0 font-mono text-[0.8rem] sm:text-sm px-4 py-3 overflow-x-auto no-scrollbar whitespace-nowrap">
          <span className="text-saffron select-none">$ </span>
          {command}
        </code>
        <button
          type="button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(command);
              setCopied(true);
              setTimeout(() => setCopied(false), 1600);
            } catch {}
          }}
          className={`px-4 font-mono text-xs border-l ${dark ? "border-line-dark hover:bg-ink-3" : "border-line hover:bg-paper-3"} transition-colors shrink-0`}
          aria-label="Copy command"
        >
          {copied ? "copied ✓" : "copy"}
        </button>
      </div>
    </div>
  );
}
