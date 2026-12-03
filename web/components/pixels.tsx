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
 * Jaali lattice: the carved stone screen of Mughal buildings, as pixels. A 10-cell tile holds an
 * eight-point star (a square ring and a diamond ring laid over each other) with diagonal ties to the
 * next tile. It only shows through the lens around the pointer.
 */
const JP = 10;
function jaali(x: number, y: number) {
  const u = Math.abs((((x % JP) + JP) % JP) - (JP - 1) / 2);
  const v = Math.abs((((y % JP) + JP) % JP) - (JP - 1) / 2);
  if (Math.max(u, v) === 2.5) return true; // square ring
  if (u + v === 4) return true; // diamond ring
  if (u === v && u >= 3.5) return true; // diagonal ties to the neighbouring stars
  return false;
}

const STEPS = 12; // brightness is quantised so only cells whose step changes get repainted
const JAALI = 100;

/**
 * Pixel-noise background: soft blobs of lighter/darker cells and a faint pixel crown.
 *
 * Mouse behaviour (the cursor itself is never replaced):
 * - a soft pool of light eases after the pointer and drifts back to rest over the crown when it leaves;
 * - inside a small lens around the pointer a gold jaali lattice shows through, with a dithered edge.
 * Elements marked `data-quiet` inside the same parent keep the pixels calm behind them so text stays legible.
 * Static on touch devices and under reduced motion. Put it inside a `relative isolate overflow-hidden` parent.
 */
export function PixelField({ cell = 8, seed = 7, crown = true, tone = "blue", lens = true, className = "" }: { cell?: number; seed?: number; crown?: boolean; tone?: "blue" | "light"; lens?: boolean; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const host = canvas?.parentElement;
    if (!canvas || !host) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const noise = makeNoise(seed);
    const noise2 = makeNoise(seed + 11);
    const light = tone === "light";
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches || !window.matchMedia("(pointer: fine)").matches;

    // colour per quantised step: positive = lighter cells, negative = darker wells
    const fill = (s: number) => {
      if (s === JAALI) return light ? "rgba(0,119,75,0.16)" : "rgba(236,200,128,0.3)";
      const v = s / (STEPS * 3);
      if (light) return `rgba(1,1,1,${Math.min(0.09, Math.abs(v) * 0.22)})`;
      return v > 0 ? `rgba(150,255,200,${v * 0.85})` : `rgba(0,34,20,${-v})`;
    };
    const palette = new Map<number, string>();
    const colour = (s: number) => palette.get(s) ?? (palette.set(s, fill(s)), palette.get(s)!);

    let w = 0, h = 0, cols = 0, rows = 0, sigma = 1, radius = 140;
    let base = new Float32Array(0), quiet = new Float32Array(0), edge = new Float32Array(0), drawn = new Int16Array(0);
    const pos = { x: 0, y: 0 }, target = { x: 0, y: 0 };
    let lensK = 0, lensT = 0, raf = 0, visible = true;
    const rest = () => ({ x: w * 0.7, y: h * 0.26 });

    const markQuiet = () => {
      quiet.fill(1);
      const box = canvas.getBoundingClientRect();
      const pad = 40;
      host.querySelectorAll<HTMLElement>("[data-quiet]").forEach((el) => {
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height) return;
        const l = r.left - box.left, t = r.top - box.top, rr = l + r.width, b = t + r.height;
        const x0 = Math.max(0, Math.floor((l - pad) / cell)), x1 = Math.min(cols - 1, Math.floor((rr + pad) / cell));
        const y0 = Math.max(0, Math.floor((t - pad) / cell)), y1 = Math.min(rows - 1, Math.floor((b + pad) / cell));
        for (let y = y0; y <= y1; y++)
          for (let x = x0; x <= x1; x++) {
            const cx = (x + 0.5) * cell, cy = (y + 0.5) * cell;
            const d = Math.hypot(Math.max(l - cx, 0, cx - rr), Math.max(t - cy, 0, cy - b));
            const q = 0.3 + 0.7 * Math.min(1, d / pad);
            const i = y * cols + x;
            if (q < quiet[i]) quiet[i] = q;
          }
      });
    };

    const step = (i: number) => {
      const x = i % cols, y = (i - x) / cols;
      const dx = (x + 0.5) * cell - pos.x, dy = (y + 0.5) * cell - pos.y;
      const d2 = dx * dx + dy * dy;
      const q = quiet[i];
      if (lensK > 0 && q > 0.9) {
        const k = Math.min(1, Math.max(0, (radius - Math.sqrt(d2)) / (radius * 0.5))) * lensK;
        if (k > edge[i] && jaali(x, y)) return JAALI;
      }
      const pool = Math.exp(-d2 / (2 * sigma * sigma));
      const v = base[i] * q * (0.75 + 0.5 * pool);
      return Math.max(-STEPS, Math.min(STEPS, Math.round(v * STEPS * 3)));
    };

    const paint = (all = false) => {
      for (let i = 0; i < drawn.length; i++) {
        const s = step(i);
        if (!all && s === drawn[i]) continue;
        drawn[i] = s;
        const x = i % cols, y = (i - x) / cols;
        ctx.clearRect(x * cell, y * cell, cell, cell);
        if (s !== 0) {
          ctx.fillStyle = colour(s);
          ctx.fillRect(x * cell, y * cell, cell, cell);
        }
      }
    };

    const build = () => {
      const r = canvas.getBoundingClientRect();
      w = Math.ceil(r.width);
      h = Math.ceil(r.height);
      if (!w || !h) return;
      canvas.width = w;
      canvas.height = h;
      cols = Math.ceil(w / cell);
      rows = Math.ceil(h / cell);
      const n = cols * rows;
      base = new Float32Array(n);
      quiet = new Float32Array(n);
      edge = new Float32Array(n);
      drawn = new Int16Array(n);
      sigma = Math.max(w, h) * 0.2;
      radius = Math.min(150, Math.max(70, Math.min(w, h) * 0.35));
      const dither = rng(seed + 3);
      const cs = Math.max(4, Math.floor(Math.min(cols * 0.5, rows * 1.1) / 13));
      const cx0 = Math.floor(cols * 0.52), cy0 = Math.floor(rows * 0.12);
      for (let y = 0; y < rows; y++)
        for (let x = 0; x < cols; x++) {
          const nv = noise(x / 18, y / 14) * 0.7 + noise2(x / 6, y / 6) * 0.3;
          let v = 0;
          if (nv > 0.58) v = (nv - 0.58) * 0.55; // light blobs
          else if (nv < 0.34) v = -(0.34 - nv) * 0.7; // dark wells
          const d = dither();
          v += d < 0.12 ? 0.05 : d > 0.9 ? -0.06 : 0; // per-cell dither so the grid reads everywhere
          if (crown) {
            const gx = Math.floor((x - cx0) / cs), gy = Math.floor((y - cy0) / cs);
            if (gy >= 0 && gy < CROWN.length && gx >= 0 && gx < 13 && CROWN[gy][gx] === "#") v += 0.07 + noise2(x / 3, y / 3) * 0.06;
          }
          const i = y * cols + x;
          base[i] = v;
          edge[i] = 0.05 + dither() * 0.95;
        }
      const p = rest();
      if (!lensT) { pos.x = target.x = p.x; pos.y = target.y = p.y; }
      markQuiet();
      ctx.clearRect(0, 0, w, h);
      paint(true);
    };

    const tick = () => {
      raf = 0;
      pos.x += (target.x - pos.x) * 0.085;
      pos.y += (target.y - pos.y) * 0.085;
      lensK += (lensT - lensK) * 0.12;
      const settled = Math.abs(target.x - pos.x) < 0.5 && Math.abs(target.y - pos.y) < 0.5 && Math.abs(lensT - lensK) < 0.01;
      if (settled) { pos.x = target.x; pos.y = target.y; lensK = lensT; }
      paint();
      if (!settled && visible) raf = requestAnimationFrame(tick);
    };
    const kick = () => { if (!raf && visible) raf = requestAnimationFrame(tick); };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || !visible || !w) return;
      const r = canvas.getBoundingClientRect();
      const x = e.clientX - r.left, y = e.clientY - r.top;
      const inside = x >= 0 && y >= 0 && x <= r.width && y <= r.height;
      const p = inside ? { x, y } : rest();
      target.x = p.x;
      target.y = p.y;
      lensT = inside && lens ? 1 : 0;
      kick();
    };
    const onLeave = () => {
      const p = rest();
      target.x = p.x;
      target.y = p.y;
      lensT = 0;
      kick();
    };

    build();
    let cols0 = cols, rows0 = rows;
    const ro = new ResizeObserver(() => {
      const r = canvas.getBoundingClientRect();
      if (Math.ceil(r.width / cell) !== cols0 || Math.ceil(r.height / cell) !== rows0) { build(); cols0 = cols; rows0 = rows; }
    });
    ro.observe(canvas);
    let alive = true;
    document.fonts?.ready.then(() => { if (alive) { markQuiet(); paint(); } });
    const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible) kick(); });
    io.observe(canvas);
    if (!still) {
      window.addEventListener("pointermove", onMove, { passive: true });
      document.documentElement.addEventListener("pointerleave", onLeave);
    }
    return () => {
      alive = false;
      ro.disconnect();
      io.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, [cell, seed, crown, tone, lens]);
  return <canvas ref={ref} aria-hidden className={`pointer-events-none absolute inset-0 -z-10 h-full w-full pixelated ${className}`} />;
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

/** Jaali-bordered side rails on wide screens (emerald sections). */
export function Rails() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-y-0 inset-x-0 -z-10 hidden lg:block">
      <div className="rail left-0 border-r border-white/20" />
      <div className="rail right-0 border-l border-white/20" />
    </div>
  );
}
