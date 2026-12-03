"use client";
import { useEffect, useRef } from "react";

/**
 * Background for heroes: a fine graph-paper dot grid. Near the cursor the dots darken and a few
 * pick up the accent, like ink soaking into paper. Calm, no glow. Only animates while on screen
 * and while the pointer moves; static under reduced motion.
 * Props keep the old PixelField signature so every page picks up the look.
 */
export function PixelField({ cell, className = "" }: { cell?: number; seed?: number; crown?: boolean; tone?: "blue" | "light"; className?: string; aurora?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const gap = cell && cell <= 6 ? 18 : 22;

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = 0, h = 0, raf = 0, visible = false, running = false;
    const p = { x: -9999, y: -9999, tx: -9999, ty: -9999, a: 0, ta: 0 };
    const R = 150;

    const size = () => {
      const r = canvas.getBoundingClientRect();
      w = r.width;
      h = r.height;
      canvas.width = Math.ceil(w * dpr);
      canvas.height = Math.ceil(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const draw = () => {
      p.x += (p.tx - p.x) * 0.12;
      p.y += (p.ty - p.y) * 0.12;
      p.a += (p.ta - p.a) * 0.08;
      ctx.clearRect(0, 0, w, h);
      const cols = Math.ceil(w / gap) + 1, rows = Math.ceil(h / gap) + 1;
      const ox = (w - (cols - 1) * gap) / 2, oy = (h - (rows - 1) * gap) / 2;
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const x = ox + i * gap, y = oy + j * gap;
          let f = 0;
          if (p.a > 0.01) {
            const d = Math.hypot(x - p.x, y - p.y);
            if (d < R) f = (1 - d / R) ** 2 * p.a;
          }
          // a sparse, stable subset of dots near the cursor takes the accent
          const accent = f > 0.35 && (i * 7 + j * 13) % 5 === 0;
          ctx.fillStyle = accent ? `rgba(224,78,27,${0.25 + f * 0.6})` : `rgba(20,19,15,${0.1 + f * 0.32})`;
          const r = 0.8 + f * 0.7;
          ctx.fillRect(x - r, y - r, r * 2, r * 2);
        }
      }
      const moving = Math.abs(p.tx - p.x) > 0.3 || Math.abs(p.ty - p.y) > 0.3 || Math.abs(p.ta - p.a) > 0.01;
      if (visible && !reduce && moving) raf = requestAnimationFrame(draw);
      else running = false;
    };
    const kick = () => {
      if (!running && visible && !reduce) { running = true; raf = requestAnimationFrame(draw); }
    };

    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      const x = e.clientX - r.left, y = e.clientY - r.top;
      const inside = x > -40 && y > -40 && x < r.width + 40 && y < r.height + 40;
      if (p.tx < -1000) { p.x = x; p.y = y; }
      p.tx = x;
      p.ty = y;
      p.ta = inside && e.pointerType === "mouse" ? 1 : 0;
      kick();
    };

    size();
    draw();
    const ro = new ResizeObserver(() => { size(); draw(); });
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (!visible) { cancelAnimationFrame(raf); running = false; } });
    io.observe(canvas);
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("pointermove", onMove);
    };
  }, [gap]);

  return <canvas ref={ref} aria-hidden className={`pointer-events-none absolute inset-0 -z-10 h-full w-full ${className}`} />;
}

/** Retired: aurora glows. Kept as a no-op so callers compile. */
export function Aurora() {
  return null;
}

/** Retired: section seams. Kept as a no-op so callers compile. */
export function PixelBand(props: { top: string; bottom: string; seed?: number; className?: string }) {
  void props;
  return null;
}

/** Retired: striped side rails. */
export function Rails() {
  return null;
}
