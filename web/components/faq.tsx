"use client";
import { useState } from "react";

export function Faq({ title, items }: { title: React.ReactNode; items: [string, string][] }) {
  const [open, setOpen] = useState(0);
  return (
    <div className="grid gap-10 lg:grid-cols-[480px_minmax(0,1fr)]">
      <h2 className="display text-[36px] sm:text-[44px] leading-[1.05] text-ink">{title}</h2>
      <ul>
        {items.map(([q, a], i) => (
          <li key={q} className="border-b border-line">
            <button type="button" onClick={() => setOpen(open === i ? -1 : i)} aria-expanded={open === i} className="flex w-full items-center justify-between gap-4 px-2 py-5 text-left">
              <span className="text-[17px] font-medium tracking-[-0.01em] text-ink">{q}</span>
              <svg viewBox="0 0 16 16" className={`h-4 w-4 shrink-0 transition-transform ${open === i ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden><path d="M4 6l4 4 4-4" /></svg>
            </button>
            {open === i && <p className="px-2 pb-5 -mt-1 text-sm leading-[1.6] text-ink/60">{a}</p>}
          </li>
        ))}
      </ul>
    </div>
  );
}
