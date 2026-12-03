"use client";
import { useEffect, useRef } from "react";

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Smooth value noise in [0,1]. */
function makeNoise(seed: number) {
  const r = rng(seed);
  const N = 64;
  const g = Array.from({ length: N * N }, () => r());
  const at = (x: number, y: number) => g[((y % N) + N) % N * N + (((x % N) + N) % N)];
  const sm = (t: number) => t * t * (3 - 2 * t);
  return (x: number, y: number) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    const xf = sm(x - xi), yf = sm(y - yi);
    const a = at(xi, yi), b = at(xi + 1, yi), c = at(xi, yi + 1), d = at(xi + 1, yi + 1);
    return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
  };
}

// 13×9 pixel crown used as a faint mega-silhouette in the background.
const CROWN = [
  "......#......",
  "..#..###..#..",
  "..##.###.##..",
  "#.#########.#",
  "#############",
  ".###########.",
  ".###########.",
  ".............",
  ".###########.",
];

/**
 * Pixel-noise background for emerald sections: soft blobs of lighter/darker cells, a faint pixel crown,
 * and a slow twinkle. On mouse devices the field follows the cursor: it drifts a few pixels with the pointer
 * (parallax) and the cells under the pointer light up and fade like a pixel trail.
 * Absolutely positioned; put it inside a `relative isolate overflow-hidden` parent.
 */
export function PixelField({ cell = 8, seed = 7, crown = true, tone = "blue", className = "" }: { cell?: number; seed?: number; crown?: boolean; tone?: "blue" | "light"; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const noise = makeNoise(seed);
    const noise2 = makeNoise(seed + 11);
    const dither = rng(seed + 3);
    let w = 0, h = 0, cols = 0, rows = 0;
    let levels: Float32Array = new Float32Array(0);
    let heat: Float32Array = new Float32Array(0);
    const active = new Set<number>();
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const light = tone === "light";
    const color = (v: number) => (light ? `rgba(1,1,1,${Math.min(0.09, Math.abs(v) * 0.22)})` : v > 0 ? `rgba(150,255,200,${v * 0.85})` : `rgba(0,34,20,${-v})`);
    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (let y = 0; y < rows; y++)
        for (let x = 0; x < cols; x++) {
          const v = levels[y * cols + x];
          if (Math.abs(v) < 0.015) continue;
          ctx.fillStyle = color(v);
          ctx.fillRect(x * cell, y * cell, cell, cell);
        }
    };
    const build = () => {
      const r = canvas.getBoundingClientRect();
      w = Math.ceil(r.width);
      h = Math.ceil(r.height);
      canvas.width = w;
      canvas.height = h;
      cols = Math.ceil(w / cell);
      rows = Math.ceil(h / cell);
      levels = new Float32Array(cols * rows);
      heat = new Float32Array(cols * rows);
      active.clear();
      // crown placement: right half, large
      const cs = Math.max(4, Math.floor(Math.min(cols * 0.5, rows * 1.1) / 13));
      const cx0 = Math.floor(cols * 0.52), cy0 = Math.floor(rows * 0.12);
      for (let y = 0; y < rows; y++)
        for (let x = 0; x < cols; x++) {
          const n = noise(x / 18, y / 14) * 0.7 + noise2(x / 6, y / 6) * 0.3;
          let v = 0;
          if (n > 0.58) v = (n - 0.58) * 0.55; // light blobs
          else if (n < 0.34) v = -(0.34 - n) * 0.7; // dark wells
          // per-cell dither so the pixel grid reads everywhere
          const d = dither();
          v += d < 0.12 ? 0.05 : d > 0.9 ? -0.06 : 0;
          if (crown) {
            const gx = Math.floor((x - cx0) / cs), gy = Math.floor((y - cy0) / cs);
            if (gy >= 0 && gy < CROWN.length && gx >= 0 && gx < 13 && CROWN[gy][gx] === "#") v += 0.07 + noise2(x / 3, y / 3) * 0.06;
          }
          levels[y * cols + x] = v;
        }
      draw();
    };
    build();
    const ro = new ResizeObserver(build);
    ro.observe(canvas);
    let t = 0;
    const r = rng(seed + 99);
    const tick = () => {
      // twinkle: nudge a handful of cells
      for (let i = 0; i < 40; i++) {
        const idx = Math.floor(r() * levels.length);
        if (active.has(idx)) continue;
        const x = idx % cols, y = Math.floor(idx / cols);
        const base = levels[idx];
        const v = base + (r() - 0.5) * 0.08;
        ctx.clearRect(x * cell, y * cell, cell, cell);
        if (Math.abs(v) > 0.015) {
          ctx.fillStyle = color(v);
          ctx.fillRect(x * cell, y * cell, cell, cell);
        }
      }
      t = window.setTimeout(tick, 140);
    };
    if (!reduce) tick();

    // ---- cursor: pixel trail + parallax drift (mouse only, not in light tone) ----
    const glow = (v: number) => `rgba(205,255,228,${Math.min(0.75, v * 0.7)})`;
    const paint = (idx: number) => {
      const x = idx % cols, y = Math.floor(idx / cols);
      ctx.clearRect(x * cell, y * cell, cell, cell);
      const base = levels[idx];
      if (Math.abs(base) > 0.015) {
        ctx.fillStyle = color(base);
        ctx.fillRect(x * cell, y * cell, cell, cell);
      }
      const hv = heat[idx];
      if (hv > 0.02) {
        ctx.fillStyle = glow(hv);
        ctx.fillRect(x * cell, y * cell, cell, cell);
      }
    };
    let raf = 0, running = false;
    const frame = () => {
      for (const idx of active) {
        heat[idx] *= 0.9;
        paint(idx);
        if (heat[idx] < 0.02) { heat[idx] = 0; paint(idx); active.delete(idx); }
      }
      if (active.size) raf = requestAnimationFrame(frame);
      else running = false;
    };
    const R = 5; // radius in cells
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || !cols) return;
      const rect = canvas.getBoundingClientRect();
      const px = e.clientX - rect.left, py = e.clientY - rect.top;
      if (px < 0 || py < 0 || px > rect.width || py > rect.height) return;
      // parallax: drift up to 10px with the pointer
      const nx = px / rect.width - 0.5, ny = py / rect.height - 0.5;
      canvas.style.transform = `translate3d(${nx * 10}px, ${ny * 10}px, 0)`;
      const cx = Math.floor(px / cell), cy = Math.floor(py / cell);
      for (let y = cy - R; y <= cy + R; y++) {
        if (y < 0 || y >= rows) continue;
        for (let x = cx - R; x <= cx + R; x++) {
          if (x < 0 || x >= cols) continue;
          const d = Math.hypot(x - cx, y - cy);
          if (d > R) continue;
          // keep it pixel-y: outer ring lights only a scatter of cells
          const idx = y * cols + x;
          if (d > R * 0.45 && ((idx * 2654435761) >>> 0) % 3 !== 0) continue;
          const f = (1 - d / (R + 1)) ** 1.4;
          if (f > heat[idx]) { heat[idx] = f; active.add(idx); }
        }
      }
      if (!running) { running = true; raf = requestAnimationFrame(frame); }
    };
    const interactive = !reduce && !light && window.matchMedia("(pointer: fine)").matches;
    if (interactive) window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      ro.disconnect();
      clearTimeout(t);
      cancelAnimationFrame(raf);
      if (interactive) window.removeEventListener("pointermove", onMove);
    };
  }, [cell, seed, crown, tone]);
  return <canvas ref={ref} aria-hidden className={`pointer-events-none absolute -inset-3 -z-10 h-[calc(100%+1.5rem)] w-[calc(100%+1.5rem)] pixelated transition-transform duration-700 ease-out ${className}`} />;
}

/**
 * Pixel dissolve band between two section colours. `top` is the colour that breaks apart downward into `bottom`.
 */
export function PixelBand({ top, bottom, seed = 3, className = "" }: { top: string; bottom: string; seed?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const draw = () => {
      const r = canvas.getBoundingClientRect();
      const w = Math.ceil(r.width), h = Math.ceil(r.height);
      canvas.width = w;
      canvas.height = h;
      const cell = h >= 80 ? 15 : 10;
      const rows = Math.round(h / cell), cols = Math.ceil(w / cell);
      const rand = rng(seed);
      ctx.fillStyle = bottom;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = top;
      for (let y = 0; y < rows; y++) {
        const p = 1 - (y + 0.5) / rows; // probability the top colour survives
        for (let x = 0; x < cols; x++) if (rand() < p * p * 1.05 + (y === 0 ? 0.4 : 0)) ctx.fillRect(x * cell, y * cell, cell, cell);
      }
    };
    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(canvas);
    return () => ro.disconnect();
  }, [top, bottom, seed]);
  return (
    <div aria-hidden className={`relative block h-[60px] w-full overflow-hidden sm:h-[90px] ${className}`}>
      <canvas ref={ref} className="absolute inset-0 h-full w-full pixelated" />
    </div>
  );
}

/** Striped side rails on wide screens (blue sections). */
export function Rails() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-y-0 inset-x-0 -z-10 hidden lg:block">
      <div className="rail left-0 border-r border-white/20" />
      <div className="rail right-0 border-l border-white/20" />
    </div>
  );
}
