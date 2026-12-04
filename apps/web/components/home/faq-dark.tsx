"use client";
import { AnimatePresence, motion } from "motion/react";
import { Plus } from "lucide-react";
import { useState } from "react";

/** Plain-language questions, one open at a time. */
export function FaqDark({ items }: { items: { q: string; a: React.ReactNode }[] }) {
  const [open, setOpen] = useState(0);
  return (
    <ul className="divide-y divide-white/10 border-y border-white/10">
      {items.map((it, i) => {
        const on = open === i;
        return (
          <li key={it.q}>
            <button type="button" aria-expanded={on} onClick={() => setOpen(on ? -1 : i)} className="flex w-full items-center justify-between gap-6 py-6 text-left">
              <span className="display text-[19px] text-white sm:text-[22px]">{it.q}</span>
              <Plus aria-hidden className={`size-5 shrink-0 text-signal transition-transform duration-300 ${on ? "rotate-45" : ""}`} />
            </button>
            <AnimatePresence initial={false}>
              {on && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3, ease: [0.2, 0.7, 0.2, 1] }} className="overflow-hidden">
                  <div className="max-w-[640px] pb-6 text-[16px] leading-relaxed text-white/80">{it.a}</div>
                </motion.div>
              )}
            </AnimatePresence>
          </li>
        );
      })}
    </ul>
  );
}
