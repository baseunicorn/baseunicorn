"use client";
import Link from "next/link";
import { useState } from "react";

export function MobileMenu({ items, cta, tone }: { items: { href: string; label: string }[]; cta: { href: string; label: string }; tone: "blue" | "light" }) {
  const [open, setOpen] = useState(false);
  const bar = tone === "blue" ? "bg-white" : "bg-ink";
  return (
    <>
      <button type="button" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} onClick={() => setOpen((o) => !o)} className="flex size-10 items-center justify-center lg:hidden">
        <span className="relative block h-3 w-5">
          <span className={`absolute left-0 top-0 h-0.5 w-5 transition-transform ${bar} ${open ? "translate-y-[5px] rotate-45" : ""}`} />
          <span className={`absolute bottom-0 left-0 h-0.5 w-5 transition-transform ${bar} ${open ? "-translate-y-[5px] -rotate-45" : ""}`} />
        </span>
      </button>
      {open && (
        <div className="fixed inset-x-0 top-[76px] bottom-0 z-50 bg-void/95 text-white backdrop-blur-xl lg:hidden">
          <nav className="wrap flex flex-col gap-1 pt-6">
            {items.map((i) => (
              <Link key={i.href} href={i.href} onClick={() => setOpen(false)} className="display text-3xl py-3 border-b border-white/[0.08]">
                {i.label}
              </Link>
            ))}
            <Link href={cta.href} onClick={() => setOpen(false)} className="btn btn-white mt-8 w-full">{cta.label}</Link>
          </nav>
        </div>
      )}
    </>
  );
}
