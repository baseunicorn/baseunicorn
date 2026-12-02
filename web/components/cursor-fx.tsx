"use client";
import { useEffect, useRef } from "react";

const INTERACTIVE = "a, button, [role='button'], input, textarea, select, label, summary";

/**
 * Cursor graphics for mouse users: a precise core dot, a lagging lens ring that grows over
 * anything clickable, a glowing violet→cyan comet trail, and a ripple on click.
 * The native cursor stays visible. Disabled on touch devices and under reduced motion.
 */
export function CursorFX() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const canvas = canvasRef.current, ring = ringRef.current, dot = dotRef.current;
    if (!canvas || !ring || !dot) return;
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
    type Spark = { x: number; y: number; vx: number; vy: number; life: number; hue: number };
    type Ripple = { x: number; y: number; t: number };
    const trail: Pt[] = [];
    const sparks: Spark[] = [];
    const ripples: Ripple[] = [];
    const m = { x: -100, y: -100, rx: -100, ry: -100, s: 1, ts: 1, shown: false };
    let raf = 0, running = false;
    const TRAIL_MS = 420;

    const loop = (now: number) => {
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      while (trail.length && now - trail[0].t > TRAIL_MS) trail.shift();

      // comet trail: tapered, fading segments
      ctx.lineCap = "round";
      for (let i = 1; i < trail.length; i++) {
        const a = trail[i - 1], b = trail[i];
        const k = 1 - (now - b.t) / TRAIL_MS;
        if (k <= 0) continue;
        const mix = i / trail.length;
        const r = Math.round(139 + (62 - 139) * mix), g = Math.round(123 + (230 - 123) * mix);
        ctx.strokeStyle = `rgba(${r},${g},255,${0.55 * k})`;
        ctx.lineWidth = 1 + 5 * k;
        ctx.shadowColor = `rgba(${r},${g},255,${0.9 * k})`;
        ctx.shadowBlur = 14 * k;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      ctx.shadowBlur = 0;

      // sparks
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.x += s.vx;
        s.y += s.vy;
        s.vx *= 0.94;
        s.vy = s.vy * 0.94 + 0.02;
        s.life -= 0.025;
        if (s.life <= 0) { sparks.splice(i, 1); continue; }
        ctx.fillStyle = s.hue ? `rgba(62,230,255,${s.life})` : `rgba(160,148,255,${s.life})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, 1.3 * s.life + 0.3, 0, Math.PI * 2);
        ctx.fill();
      }

      // click ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i];
        const k = (now - r.t) / 650;
        if (k >= 1) { ripples.splice(i, 1); continue; }
        const e = 1 - (1 - k) ** 3;
        ctx.strokeStyle = `rgba(62,230,255,${0.7 * (1 - k)})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(r.x, r.y, 6 + e * 46, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = `rgba(139,123,255,${0.5 * (1 - k)})`;
        ctx.beginPath();
        ctx.arc(r.x, r.y, 4 + e * 26, 0, Math.PI * 2);
        ctx.stroke();
      }

      // lens ring eases toward the pointer
      m.rx += (m.x - m.rx) * 0.2;
      m.ry += (m.y - m.ry) * 0.2;
      m.s += (m.ts - m.s) * 0.18;
      ring.style.transform = `translate3d(${m.rx}px, ${m.ry}px, 0) translate(-50%, -50%) scale(${m.s})`;

      const settled = !trail.length && !sparks.length && !ripples.length && Math.abs(m.x - m.rx) < 0.1 && Math.abs(m.y - m.ry) < 0.1 && Math.abs(m.ts - m.s) < 0.01;
      if (settled) { running = false; return; }
      raf = requestAnimationFrame(loop);
    };
    const kick = () => {
      if (!running) { running = true; raf = requestAnimationFrame(loop); }
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const now = performance.now();
      const last = trail[trail.length - 1];
      m.x = e.clientX;
      m.y = e.clientY;
      if (!m.shown) {
        m.shown = true;
        m.rx = m.x;
        m.ry = m.y;
        ring.style.opacity = "1";
        dot.style.opacity = "1";
      }
      dot.style.transform = `translate3d(${m.x}px, ${m.y}px, 0) translate(-50%, -50%)`;
      trail.push({ x: m.x, y: m.y, t: now });
      if (last) {
        const speed = Math.hypot(m.x - last.x, m.y - last.y);
        const n = speed > 18 ? 2 : speed > 8 ? 1 : 0;
        for (let i = 0; i < n && sparks.length < 80; i++)
          sparks.push({ x: m.x, y: m.y, vx: (Math.random() - 0.5) * 2.4, vy: (Math.random() - 0.5) * 2.4, life: 0.8 + Math.random() * 0.2, hue: Math.random() > 0.5 ? 1 : 0 });
      }
      const target = e.target as Element | null;
      // feed cursor position to .glow-card borders
      const card = target?.closest?.(".glow-card") as HTMLElement | null;
      if (card) {
        const r = card.getBoundingClientRect();
        card.style.setProperty("--mx", `${m.x - r.left}px`);
        card.style.setProperty("--my", `${m.y - r.top}px`);
      }
      const hot = !!target?.closest?.(INTERACTIVE);
      m.ts = hot ? 1.7 : 1;
      ring.dataset.hot = hot ? "1" : "0";
      kick();
    };
    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      ripples.push({ x: e.clientX, y: e.clientY, t: performance.now() });
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        sparks.push({ x: e.clientX, y: e.clientY, vx: Math.cos(a) * 3.2, vy: Math.sin(a) * 3.2, life: 1, hue: i % 2 });
      }
      m.ts = m.ts * 0.8;
      kick();
    };
    const onLeave = () => {
      m.shown = false;
      ring.style.opacity = "0";
      dot.style.opacity = "0";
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
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[100] hidden [@media(pointer:fine)]:block motion-reduce:!hidden">
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      <div
        ref={ringRef}
        data-hot="0"
        className="absolute left-0 top-0 h-8 w-8 rounded-full border border-[#8b7bff]/70 opacity-0 shadow-[0_0_18px_rgba(139,123,255,0.45),inset_0_0_10px_rgba(62,230,255,0.25)] backdrop-invert-0 transition-[opacity,background-color,border-color] duration-200 data-[hot=1]:border-[#3ee6ff]/80 data-[hot=1]:bg-[#3ee6ff]/[0.07]"
      />
      <div ref={dotRef} className="absolute left-0 top-0 h-1.5 w-1.5 rounded-full bg-[#3ee6ff] opacity-0 shadow-[0_0_10px_2px_rgba(62,230,255,0.8)]" />
    </div>
  );
}
