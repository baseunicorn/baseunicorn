"use client";
import { useEffect, useState } from "react";

/**
 * Header frame. `floating`: fixed to the top over a dark page, transparent at first, then a blurred night
 * bar once you scroll. Otherwise it sits in the page's hero as before.
 */
export function HeaderBar({ floating, light, children }: { floating?: boolean; light?: boolean; children: React.ReactNode }) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    if (!floating) return;
    const on = () => setScrolled(window.scrollY > 24);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, [floating]);
  if (!floating) return <header className={`relative z-20 ${light ? "bg-white text-ink border-b border-line" : "text-white"}`}>{children}</header>;
  const skin = light
    ? `text-fg ${scrolled ? "border-b border-hair bg-white/80 backdrop-blur-md" : "border-b border-transparent"}`
    : `text-white ${scrolled ? "border-b border-white/10 bg-forest/95 backdrop-blur-md shadow-[0_8px_24px_-12px_rgb(0_0_0/.5)]" : "border-b border-transparent"}`;
  return (
    <header className={`fixed inset-x-0 top-0 z-50 transition-[background-color,border-color,backdrop-filter] duration-300 ${skin}`}>
      {children}
    </header>
  );
}
