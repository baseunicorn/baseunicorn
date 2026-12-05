"use client";
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from "motion/react";
import { Fragment, useEffect, useRef } from "react";
import { useInView } from "../motion/reveal";

/**
 * Site v4 motion kit (design/design-system.md, Motion). Everything here respects reduced motion and
 * never hides content before JavaScript runs.
 */

/** A thin signal-green line at the top of the page that fills as you scroll. */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const x = useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.3 });
  const reduce = useReducedMotion();
  if (reduce) return null;
  return <motion.div aria-hidden style={{ scaleX: x }} className="fixed inset-x-0 top-0 z-[60] h-[2px] origin-left bg-signal" />;
}

/** One listener for the whole page: sets --mx/--my on whichever `.spot` the pointer is over. */
export function Spotlight() {
  useEffect(() => {
    if (window.matchMedia("(hover: none)").matches) return;
    const on = (e: PointerEvent) => {
      const el = (e.target as Element | null)?.closest?.(".spot") as HTMLElement | null;
      if (!el) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty("--mx", `${e.clientX - r.left}px`);
      el.style.setProperty("--my", `${e.clientY - r.top}px`);
    };
    window.addEventListener("pointermove", on, { passive: true });
    return () => window.removeEventListener("pointermove", on);
  }, []);
  return null;
}

/** Splits text into words that rise in, one after another, when the line scrolls into view. */
export function Words({ text, className = "", start = 0 }: { text: string; className?: string; start?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const seen = useInView(ref, 0.2);
  const words = text.split(" ");
  return (
    <span ref={ref} data-words="" data-in={seen ? "" : undefined} className={className} aria-label={text}>
      {words.map((w, i) => (
        <Fragment key={i}><span aria-hidden className="w" style={{ ["--i" as string]: start + i }}>{w}</span>{i < words.length - 1 ? " " : ""}</Fragment>
      ))}
    </span>
  );
}

/** Hero words: pure CSS animation, so they show even before JavaScript loads. */
export function HeroWords({ text, start = 0 }: { text: string; start?: number }) {
  const words = text.split(" ");
  return (
    <span aria-label={text}>
      {words.map((w, i) => (
        <Fragment key={i}><span aria-hidden className="w w-hero" style={{ ["--i" as string]: start + i }}>{w}</span>{i < words.length - 1 ? " " : ""}</Fragment>
      ))}
    </span>
  );
}

/** The product tips back in 3D and settles flat as it scrolls into view. */
export function ScrollTilt({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "start 25%"] });
  const p = useSpring(scrollYProgress, { stiffness: 120, damping: 28, mass: 0.4 });
  const rotateX = useTransform(p, [0, 1], [18, 0]);
  const scale = useTransform(p, [0, 1], [0.92, 1]);
  const y = useTransform(p, [0, 1], [40, 0]);
  if (reduce) return <div className={className}>{children}</div>;
  return (
    <div ref={ref} className={className} style={{ perspective: 1600 }}>
      <motion.div style={{ rotateX, scale, y, transformOrigin: "50% 0%" }}>{children}</motion.div>
    </div>
  );
}

/** A gentler scroll-linked rise for big product panels further down the page. */
export function ScrollRise({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "start 35%"] });
  const p = useSpring(scrollYProgress, { stiffness: 120, damping: 28, mass: 0.4 });
  const y = useTransform(p, [0, 1], [70, 0]);
  const scale = useTransform(p, [0, 1], [0.96, 1]);
  if (reduce) return <div className={className}>{children}</div>;
  return (
    <div ref={ref} className={className}>
      <motion.div style={{ y, scale }}>{children}</motion.div>
    </div>
  );
}
