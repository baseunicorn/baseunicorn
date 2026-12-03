"use client";
import { useEffect, useRef } from "react";

const INTERACTIVE = "a, button, [role='button'], input, textarea, select, label, summary";

/**
 * Quiet cursor companion for mouse users: a thin ring (inverted against the page, so it reads on emerald and white) that eases after the pointer,
 * widens softly over anything clickable, and leaves a short, faint trail.
 * No glow, no sparks. The native cursor stays. Off on touch devices and under reduced motion.
 */
export function CursorFX() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const canvas = canvasRef.current, ring = ringRef.current;
    if (!canvas || !ring) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const size = () => {
      canvas.width = Math.ceil(innerWidth * dpr);
      canvas.height = Math.ceil(innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    size();

    type Pt = { x: number; y: number; t: number };
    const trail: Pt[] = [];
    const m = { x: -100, y: -100, rx: -100, ry: -100, s: 1, ts: 1, shown: false };
    let raf = 0, running = false;
    const TRAIL_MS = 260;

    const loop = (now: number) => {
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      while (trail.length && now - trail[0].t > TRAIL_MS) trail.shift();
      if (trail.length > 2) {
        // one smooth, tapering stroke
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        for (let i = 1; i < trail.length; i++) {
          const k = 1 - (now - trail[i].t) / TRAIL_MS;
          if (k <= 0) continue;
          ctx.strokeStyle = `rgba(255,255,255,${0.22 * k})`;
          ctx.lineWidth = 0.6 + 1.6 * k;
          ctx.beginPath();
          ctx.moveTo(trail[i - 1].x, trail[i - 1].y);
          ctx.lineTo(trail[i].x, trail[i].y);
          ctx.stroke();
        }
      }
      // critically-damped-ish follow: smooth, no overshoot
      m.rx += (m.x - m.rx) * 0.14;
      m.ry += (m.y - m.ry) * 0.14;
      m.s += (m.ts - m.s) * 0.12;
      ring.style.transform = `translate3d(${m.rx}px, ${m.ry}px, 0) translate(-50%, -50%) scale(${m.s})`;

      const settled = !trail.length && Math.abs(m.x - m.rx) < 0.1 && Math.abs(m.y - m.ry) < 0.1 && Math.abs(m.ts - m.s) < 0.005;
      if (settled) { running = false; return; }
      raf = requestAnimationFrame(loop);
    };
    const kick = () => {
      if (!running) { running = true; raf = requestAnimationFrame(loop); }
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      m.x = e.clientX;
      m.y = e.clientY;
      if (!m.shown) {
        m.shown = true;
        m.rx = m.x;
        m.ry = m.y;
        ring.style.opacity = "1";
      }
      trail.push({ x: m.x, y: m.y, t: performance.now() });
      const hot = !!(e.target as Element | null)?.closest?.(INTERACTIVE);
      m.ts = hot ? 1.45 : 1;
      ring.dataset.hot = hot ? "1" : "0";
      kick();
    };
    const onDown = () => { m.ts *= 0.85; kick(); };
    const onLeave = () => {
      m.shown = false;
      ring.style.opacity = "0";
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    window.addEventListener("resize", size);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("resize", size);
    };
  }, []);

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[100] hidden mix-blend-difference [@media(pointer:fine)]:block motion-reduce:!hidden">
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      <div
        ref={ringRef}
        data-hot="0"
        className="absolute left-0 top-0 h-7 w-7 rounded-full border border-white/60 opacity-0 transition-[opacity,background-color,border-color] duration-300 data-[hot=1]:border-white/90 data-[hot=1]:bg-white/10"
      />
    </div>
  );
}
