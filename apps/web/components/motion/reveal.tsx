"use client";
import { useEffect, useRef, useState } from "react";

/**
 * Fades and lifts its children in once they enter the viewport. Visible without JavaScript (layout adds a
 * <noscript> override) and instantly under reduced motion (globals.css).
 */
export function Reveal({ children, delay = 0, className = "", as: Tag = "div" }: { children: React.ReactNode; delay?: number; className?: string; as?: "div" | "li" | "section" }) {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, 0.15);
  return (
    <Tag ref={ref as never} data-reveal="" data-in={inView ? "" : undefined} style={{ ["--d" as string]: `${delay}ms` }} className={className}>
      {children}
    </Tag>
  );
}

/** True once the element has been at least `threshold` visible. Never flips back. */
export function useInView(ref: React.RefObject<Element | null>, threshold = 0.3) {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return;
    if (typeof IntersectionObserver === "undefined") return setSeen(true);
    // Tall blocks on phones can never reach a % threshold, so fire as soon as any part is 8% into the screen.
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } }, { threshold: 0, rootMargin: `0px 0px -${Math.round(threshold * 50)}% 0px` });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, seen, threshold]);
  return seen;
}

/** prefers-reduced-motion, read on the client. */
export function useReducedMotion() {
  const [r, setR] = useState(false);
  useEffect(() => {
    const m = window.matchMedia("(prefers-reduced-motion: reduce)");
    setR(m.matches);
    const on = () => setR(m.matches);
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);
  return r;
}
