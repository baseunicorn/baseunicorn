"use client";
import { useEffect, useRef } from "react";

/**
 * Interactive background for dark sections: a fine dot lattice that lights up, swells and bends away
 * around the cursor, with slow aurora glows behind it. Absolutely positioned; put it inside a
 * `relative isolate overflow-hidden` parent. Only animates while on screen; static under reduced motion.
 *
 * Props keep the old PixelField signature so every page picks up the new look.
 */
export function PixelField({ cell, tone = "blue", className = "", aurora = true }: { cell?: number; seed?: number; crown?: boolean; tone?: "blue" | "light"; className?: string; aurora?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const gap = cell && cell <= 6 ? 20 : 26; // old prop was a pixel size; small cells → tighter lattice

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const light = tone === "light";
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = 0, h = 0, raf = 0, visible = false, t0 = performance.now();
    // pointer in canvas space, eased
    const p = { x: -9999, y: -9999, tx: -9999, ty: -9999, a: 0, ta: 0 };

    const size = () => {
      const r = canvas.getBoundingClientRect();
      w = r.width;
      h = r.height;
      canvas.width = Math.ceil(w * dpr);
      canvas.height = Math.ceil(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const R = 190; // influence radius
    const draw = (now: number) => {
      const t = (now - t0) / 1000;
      p.x += (p.tx - p.x) * 0.16;
      p.y += (p.ty - p.y) * 0.16;
      p.a += (p.ta - p.a) * 0.08;
      ctx.clearRect(0, 0, w, h);

      // cursor spotlight
      if (p.a > 0.01) {
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, R * 1.6);
        g.addColorStop(0, light ? `rgba(139,123,255,${0.1 * p.a})` : `rgba(139,123,255,${0.16 * p.a})`);
        g.addColorStop(0.5, light ? `rgba(62,230,255,${0.04 * p.a})` : `rgba(62,230,255,${0.06 * p.a})`);
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.fillRect(p.x - R * 1.6, p.y - R * 1.6, R * 3.2, R * 3.2);
      }

      const cols = Math.ceil(w / gap) + 1, rows = Math.ceil(h / gap) + 1;
      const ox = (w - (cols - 1) * gap) / 2, oy = (h - (rows - 1) * gap) / 2;
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          let x = ox + i * gap, y = oy + j * gap;
          // slow ambient shimmer
          const wave = reduce ? 0 : Math.sin(i * 0.35 + t * 0.8) * Math.cos(j * 0.3 - t * 0.6);
          let alpha = light ? 0.07 + wave * 0.025 : 0.11 + wave * 0.05;
          let rad = 0.9;
          let hot = 0;
          if (p.a > 0.01) {
            const dx = x - p.x, dy = y - p.y;
            const d = Math.sqrt(dx * dx + dy * dy);
            if (d < R) {
              const f = (1 - d / R) ** 2 * p.a;
              hot = f;
              const push = f * 14;
              x += (dx / (d || 1)) * push;
              y += (dy / (d || 1)) * push;
              alpha += f * (light ? 0.5 : 0.85);
              rad += f * 1.6;
            }
          }
          if (hot > 0.04) {
            // violet → cyan by angle so the halo looks iridescent
            const mix = (Math.sin(Math.atan2(y - p.y, x - p.x) + t) + 1) / 2;
            const r = Math.round(139 + (62 - 139) * mix), g = Math.round(123 + (230 - 123) * mix);
            ctx.fillStyle = `rgba(${r},${g},255,${Math.min(1, alpha)})`;
          } else {
            ctx.fillStyle = light ? `rgba(7,8,15,${alpha})` : `rgba(200,205,255,${alpha})`;
          }
          ctx.beginPath();
          ctx.arc(x, y, rad, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (visible && !reduce) raf = requestAnimationFrame(draw);
    };

    const start = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(draw);
    };
    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      const x = e.clientX - r.left, y = e.clientY - r.top;
      const inside = x > -60 && y > -60 && x < r.width + 60 && y < r.height + 60;
      if (p.tx < -1000) { p.x = x; p.y = y; }
      p.tx = x;
      p.ty = y;
      p.ta = inside && e.pointerType === "mouse" ? 1 : 0;
      if (reduce && visible) draw(performance.now());
    };
    const onLeave = () => { p.ta = 0; };

    size();
    draw(performance.now());
    const ro = new ResizeObserver(() => { size(); draw(performance.now()); });
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !reduce) { t0 = performance.now() - 1000; start(); } else cancelAnimationFrame(raf);
    });
    io.observe(canvas);
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
    };
  }, [gap, tone]);

  return (
    <>
      {aurora && tone !== "light" && <Aurora />}
      <canvas ref={ref} aria-hidden className={`pointer-events-none absolute inset-0 -z-10 h-full w-full ${className}`} />
    </>
  );
}

/** Slow-drifting violet and cyan glows. */
export function Aurora() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-20 overflow-hidden">
      <div className="absolute -left-[10%] -top-[30%] h-[70%] w-[60%] rounded-full bg-[radial-gradient(closest-side,rgba(139,123,255,0.32),transparent)] blur-2xl [animation:aurora_18s_ease-in-out_infinite]" />
      <div className="absolute -right-[15%] top-[10%] h-[65%] w-[55%] rounded-full bg-[radial-gradient(closest-side,rgba(62,230,255,0.18),transparent)] blur-2xl [animation:aurora_22s_ease-in-out_infinite_reverse]" />
      <div className="absolute bottom-[-35%] left-[25%] h-[60%] w-[50%] rounded-full bg-[radial-gradient(closest-side,rgba(214,107,255,0.14),transparent)] blur-2xl [animation:aurora_26s_ease-in-out_infinite]" />
    </div>
  );
}

/** Smooth gradient seam between two section colours. */
export function PixelBand({ top, bottom, className = "" }: { top: string; bottom: string; seed?: number; className?: string }) {
  return <div aria-hidden className={`h-[60px] w-full sm:h-[90px] ${className}`} style={{ background: `linear-gradient(${top}, ${bottom})` }} />;
}

/** Retired: the striped side rails. Kept as a no-op so older pages still compile. */
export function Rails() {
  return null;
}
