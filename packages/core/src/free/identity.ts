/**
 * Identity lite (ARCHITECTURE §5): fully deterministic, no image models.
 * Category → mood → curated palettes (each checked to WCAG 4.5:1 for the pairs a brand actually uses) and curated
 * OFL font pairs (Google Fonts). SVG wordmark, monogram and a one-page brand sheet. Pure code: also runs in the browser.
 */
import type { CategorySlug } from "../schemas";
import type { FontPair, IdentityInput, IdentityOutput, Palette } from "./schemas";

export const MIN_CONTRAST = 4.5;

// ── WCAG 2.x contrast
export function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  if (!/^[0-9a-f]{6}$/i.test(full)) throw new Error(`Bad colour ${hex}`);
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)) as [number, number, number];
}
export function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100;
}

type RawPalette = { id: string; name: string; primary: string; accent: string; ink: string; paper: string; muted: string };
/** Hand-picked. Every palette that ships must pass `checkPalette` (a test enforces it). */
export const PALETTES: RawPalette[] = [
  { id: "clinic-teal", name: "Clinic teal", primary: "#0b5d5b", accent: "#bfe8df", ink: "#0f1c1c", paper: "#f7fbfa", muted: "#5b6b6a" },
  { id: "lab-blue", name: "Lab blue", primary: "#1d3f8f", accent: "#cfe0ff", ink: "#0d1426", paper: "#ffffff", muted: "#5a6478" },
  { id: "mint-slate", name: "Mint and slate", primary: "#2f4858", accent: "#b8f2d0", ink: "#14202a", paper: "#fbfdfc", muted: "#5f6d75" },
  { id: "paprika", name: "Paprika", primary: "#a63a1e", accent: "#ffd9a8", ink: "#2a1510", paper: "#fffaf3", muted: "#7a5d52" },
  { id: "mustard-cocoa", name: "Mustard and cocoa", primary: "#5b3a1e", accent: "#f6c445", ink: "#22160c", paper: "#fff8ec", muted: "#7a6650" },
  { id: "chilli-cream", name: "Chilli and cream", primary: "#b3122e", accent: "#ffe3c2", ink: "#240a0f", paper: "#fffbf5", muted: "#7c5a5f" },
  { id: "blush-plum", name: "Blush and plum", primary: "#6b2d5c", accent: "#f7d6e0", ink: "#24121f", paper: "#fffafb", muted: "#7a6472" },
  { id: "sand-noir", name: "Sand and noir", primary: "#1f1f1f", accent: "#e9d8c4", ink: "#111111", paper: "#fbf8f4", muted: "#6e665d" },
  { id: "rose-gold", name: "Rose and gold", primary: "#8a3b4a", accent: "#f0d9a8", ink: "#2b1418", paper: "#fffaf6", muted: "#7d6466" },
  { id: "volt", name: "Volt", primary: "#111827", accent: "#c6f432", ink: "#0b0f19", paper: "#ffffff", muted: "#5b6170" },
  { id: "signal-orange", name: "Signal orange", primary: "#b43f00", accent: "#ffe0c7", ink: "#1a0d05", paper: "#ffffff", muted: "#6e5b50" },
  { id: "electric-indigo", name: "Electric indigo", primary: "#3a2fb5", accent: "#d9d6ff", ink: "#110f2b", paper: "#ffffff", muted: "#5f5c7a" },
  { id: "tulsi", name: "Tulsi", primary: "#3e5a1f", accent: "#e6dcae", ink: "#1a2210", paper: "#fbf9f0", muted: "#6a6b55" },
  { id: "turmeric-clay", name: "Turmeric and clay", primary: "#8c3f1d", accent: "#f5c84c", ink: "#2a160b", paper: "#fdf8ee", muted: "#7b6552" },
  { id: "forest-moss", name: "Forest and moss", primary: "#1f4d3a", accent: "#cfe3b4", ink: "#0e1f17", paper: "#f9fbf6", muted: "#5d6b62" },
  { id: "sky-sunshine", name: "Sky and sunshine", primary: "#1f5f99", accent: "#ffe58a", ink: "#0e1d2c", paper: "#ffffff", muted: "#5b6a78" },
  { id: "berry-pop", name: "Berry pop", primary: "#a3195b", accent: "#ffd1e3", ink: "#2a0b19", paper: "#fffafc", muted: "#7a5d6b" },
  { id: "leaf-peach", name: "Leaf and peach", primary: "#2e6b3a", accent: "#ffd2b8", ink: "#13261a", paper: "#fffbf7", muted: "#5f6e63" },
  { id: "oak-ember", name: "Oak and ember", primary: "#4a2a17", accent: "#e9a15b", ink: "#1c0f08", paper: "#fbf5ec", muted: "#75604f" },
  { id: "ink-brass", name: "Ink and brass", primary: "#16243b", accent: "#d9b26a", ink: "#0b1220", paper: "#faf7f0", muted: "#5f6573" },
];

export function checkPalette(p: RawPalette): { ok: boolean; contrast: Palette["contrast"] } {
  const contrast = { inkOnPaper: contrastRatio(p.ink, p.paper), paperOnPrimary: contrastRatio(p.paper, p.primary), inkOnAccent: contrastRatio(p.ink, p.accent) };
  return { ok: Object.values(contrast).every((c) => c >= MIN_CONTRAST), contrast };
}

const toPalette = (p: RawPalette, contrast: Palette["contrast"]): Palette => ({
  id: p.id,
  name: p.name,
  swatches: [
    { role: "primary", hex: p.primary },
    { role: "accent", hex: p.accent },
    { role: "ink", hex: p.ink },
    { role: "paper", hex: p.paper },
    { role: "muted", hex: p.muted },
  ],
  contrast,
});

const gf = (heading: string, hw: number, body: string) =>
  `https://fonts.googleapis.com/css2?family=${heading.replace(/ /g, "+")}:wght@${hw}&family=${body.replace(/ /g, "+")}:wght@400;600&display=swap`;
const pair = (id: string, heading: string, headingWeight: number, body: string, feel: string): FontPair => ({ id, heading, body, headingWeight, licence: "OFL-1.1", feel, cssUrl: gf(heading, headingWeight, body) });

/** All SIL Open Font Licence families on Google Fonts. */
export const FONT_PAIRS: FontPair[] = [
  pair("fraunces-inter", "Fraunces", 600, "Inter", "Warm and editorial"),
  pair("dmserif-dmsans", "DM Serif Display", 400, "DM Sans", "Classic and premium"),
  pair("playfair-source", "Playfair Display", 600, "Source Sans 3", "Luxury and refined"),
  pair("spacegrotesk-inter", "Space Grotesk", 600, "Inter", "Technical and precise"),
  pair("sora-manrope", "Sora", 600, "Manrope", "Modern and clean"),
  pair("archivoblack-archivo", "Archivo Black", 400, "Archivo", "Bold and sporty"),
  pair("cormorant-lato", "Cormorant Garamond", 600, "Lato", "Elegant and calm"),
  pair("baloo-nunito", "Baloo 2", 700, "Nunito", "Playful and friendly"),
  pair("outfit-worksans", "Outfit", 600, "Work Sans", "Friendly and simple"),
  pair("syne-inter", "Syne", 700, "Inter", "Edgy and fashion-forward"),
];

type Mood = { name: string; palettes: string[]; fonts: string[] };
export const MOODS: Record<string, Mood> = {
  clinical: { name: "Fresh and clinical", palettes: ["clinic-teal", "lab-blue", "mint-slate"], fonts: ["sora-manrope", "spacegrotesk-inter", "outfit-worksans"] },
  appetising: { name: "Warm and appetising", palettes: ["paprika", "mustard-cocoa", "chilli-cream"], fonts: ["fraunces-inter", "baloo-nunito", "dmserif-dmsans"] },
  premium: { name: "Soft and premium", palettes: ["blush-plum", "sand-noir", "rose-gold"], fonts: ["playfair-source", "cormorant-lato", "dmserif-dmsans"] },
  energetic: { name: "Bold and energetic", palettes: ["volt", "signal-orange", "electric-indigo"], fonts: ["archivoblack-archivo", "spacegrotesk-inter", "syne-inter"] },
  rooted: { name: "Earthy and rooted", palettes: ["tulsi", "turmeric-clay", "forest-moss"], fonts: ["fraunces-inter", "cormorant-lato", "outfit-worksans"] },
  playful: { name: "Playful and gentle", palettes: ["sky-sunshine", "berry-pop", "leaf-peach"], fonts: ["baloo-nunito", "outfit-worksans", "sora-manrope"] },
  heritage: { name: "Crafted and heritage", palettes: ["oak-ember", "ink-brass", "sand-noir"], fonts: ["dmserif-dmsans", "playfair-source", "cormorant-lato"] },
};

export const CATEGORY_MOOD: Record<CategorySlug, keyof typeof MOODS> = {
  "food-beverage": "appetising", supplements: "clinical", beauty: "premium", "home-care": "clinical", fashion: "premium",
  "footwear-accessories": "energetic", jewellery: "premium", "baby-kids": "playful", "pet-care": "playful", "home-kitchen": "appetising",
  electronics: "energetic", "sports-fitness": "energetic", "wellness-ayurveda": "rooted", "alcohol-regulated": "heritage", "gifting-stationery": "playful",
};

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

export function initialsOf(name: string): string {
  const words = name.trim().split(/[\s-]+/).filter(Boolean);
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
  const w = words[0] ?? "B";
  const caps = w.slice(1).match(/[A-Z]/);
  return (w[0] + (caps ? caps[0] : "")).toUpperCase();
}

export function runIdentity(input: IdentityInput): IdentityOutput {
  const moodKey = CATEGORY_MOOD[input.category] ?? "clinical";
  const mood = MOODS[moodKey];
  const palettes = mood.palettes
    .map((id) => PALETTES.find((p) => p.id === id)!)
    .map((p) => ({ p, c: checkPalette(p) }))
    .filter((x) => x.c.ok)
    .map((x) => toPalette(x.p, x.c.contrast));
  const fonts = mood.fonts.map((id) => FONT_PAIRS.find((f) => f.id === id)!);
  const seed = hash(input.name.toLowerCase());
  return {
    name: input.name.trim(),
    mood: mood.name,
    palettes,
    fonts,
    pick: { palette: palettes[seed % palettes.length]?.id ?? "", font: fonts[(seed >>> 4) % fonts.length].id },
    initials: initialsOf(input.name),
  };
}

// ── SVG
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const sw = (p: Palette, role: Palette["swatches"][number]["role"]) => p.swatches.find((s) => s.role === role)!.hex;
const fontStyle = (f: FontPair) => `<style>@import url('${esc(f.cssUrl)}');</style>`;

/** Wordmark: the name set in the heading font. `inverse` puts paper-coloured text on the primary colour. */
export function wordmarkSvg(name: string, font: FontPair, palette: Palette, inverse = false): string {
  const size = 96;
  const width = Math.max(320, Math.round(name.length * size * 0.62 + 120));
  const height = 200;
  const bg = inverse ? sw(palette, "primary") : sw(palette, "paper");
  const fg = inverse ? sw(palette, "paper") : sw(palette, "primary");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">${fontStyle(font)}<rect width="100%" height="100%" fill="${bg}"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" font-family="'${esc(font.heading)}', serif" font-weight="${font.headingWeight}" font-size="${size}" fill="${fg}">${esc(name)}</text></svg>`;
}

/** Monogram: initials in a circle (or a rounded square when the name is two words). */
export function monogramSvg(initials: string, font: FontPair, palette: Palette): string {
  const shape = initials.length > 1 ? `<rect x="8" y="8" width="184" height="184" rx="36" fill="${sw(palette, "primary")}"/>` : `<circle cx="100" cy="100" r="92" fill="${sw(palette, "primary")}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">${fontStyle(font)}${shape}<text x="100" y="106" dominant-baseline="middle" text-anchor="middle" font-family="'${esc(font.heading)}', serif" font-weight="${font.headingWeight}" font-size="${initials.length > 1 ? 84 : 110}" fill="${sw(palette, "paper")}">${esc(initials)}</text></svg>`;
}

/** One-page brand sheet (A4 proportions): wordmark, monogram, palette with contrast, type specimen. */
export function brandSheetSvg(out: IdentityOutput, paletteId?: string, fontId?: string): string {
  const palette = out.palettes.find((p) => p.id === (paletteId ?? out.pick.palette)) ?? out.palettes[0];
  const font = out.fonts.find((f) => f.id === (fontId ?? out.pick.font)) ?? out.fonts[0];
  const W = 1240;
  const H = 1754;
  const ink = sw(palette, "ink");
  const muted = sw(palette, "muted");
  const head = `font-family="'${esc(font.heading)}', serif" font-weight="${font.headingWeight}"`;
  const body = `font-family="'${esc(font.body)}', sans-serif"`;
  const swatches = palette.swatches
    .map((s, i) => {
      const x = 80 + i * 220;
      return `<rect x="${x}" y="900" width="200" height="200" fill="${s.hex}" stroke="#00000014"/><text x="${x}" y="1140" ${body} font-size="26" font-weight="600" fill="${ink}">${s.role}</text><text x="${x}" y="1176" ${body} font-size="24" fill="${muted}">${s.hex.toUpperCase()}</text>`;
    })
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${fontStyle(font)}
<rect width="100%" height="100%" fill="${sw(palette, "paper")}"/>
<text x="80" y="110" ${body} font-size="26" letter-spacing="4" fill="${muted}">BRAND SHEET · ${esc(out.mood.toUpperCase())}</text>
<rect x="80" y="160" width="${W - 160}" height="420" fill="${sw(palette, "primary")}"/>
<text x="${W / 2}" y="380" dominant-baseline="middle" text-anchor="middle" ${head} font-size="${Math.min(150, Math.round(1800 / Math.max(out.name.length, 6)))}" fill="${sw(palette, "paper")}">${esc(out.name)}</text>
<g transform="translate(80 640)"><circle cx="90" cy="90" r="90" fill="${sw(palette, "accent")}"/><text x="90" y="96" dominant-baseline="middle" text-anchor="middle" ${head} font-size="80" fill="${ink}">${esc(out.initials)}</text></g>
<text x="320" y="700" ${head} font-size="64" fill="${ink}">${esc(out.name)}</text>
<text x="320" y="760" ${body} font-size="28" fill="${muted}">${esc(font.heading)} for headings · ${esc(font.body)} for text · ${esc(font.feel)}</text>
${swatches}
<text x="80" y="1260" ${body} font-size="26" fill="${muted}">Contrast (WCAG AA needs 4.5:1): text on paper ${palette.contrast.inkOnPaper}:1 · paper on primary ${palette.contrast.paperOnPrimary}:1 · text on accent ${palette.contrast.inkOnAccent}:1</text>
<text x="80" y="1380" ${head} font-size="72" fill="${ink}">Aa Bb Cc 123</text>
<text x="80" y="1450" ${body} font-size="32" fill="${ink}">The quick brown fox jumps over the lazy dog. Body copy in ${esc(font.body)}.</text>
<text x="80" y="${H - 80}" ${body} font-size="22" fill="${muted}">Fonts: SIL Open Font Licence 1.1 (Google Fonts). Made with BaseUnicorn free tools · baseunicorn.com</text>
</svg>`;
}
