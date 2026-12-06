"use client";
import { brandSheetSvg, monogramSvg, wordmarkSvg } from "@baseunicorn/core/free/identity";
import type { FontPair, IdentityOutput, Palette } from "@baseunicorn/core/free/schemas";
import { useMemo, useState } from "react";
import { track } from "../analytics";

const hex = (p: Palette, role: Palette["swatches"][number]["role"]) => p.swatches.find((s) => s.role === role)!.hex;

function download(name: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
const svgBlob = (svg: string) => new Blob([svg], { type: "image/svg+xml" });

/** PNG by drawing text on a canvas with the loaded web font (an SVG image can't load external fonts on a canvas). */
async function pngOf(kind: "wordmark" | "monogram", text: string, font: FontPair, palette: Palette, inverse: boolean): Promise<Blob | null> {
  const size = kind === "wordmark" ? 192 : 220;
  await document.fonts.load(`${font.headingWeight} ${size}px "${font.heading}"`).catch(() => undefined);
  const c = document.createElement("canvas");
  const ctx = c.getContext("2d")!;
  ctx.font = `${font.headingWeight} ${size}px "${font.heading}", serif`;
  if (kind === "wordmark") {
    c.width = Math.ceil(ctx.measureText(text).width + 240);
    c.height = 400;
  } else c.width = c.height = 400;
  ctx.font = `${font.headingWeight} ${size}px "${font.heading}", serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  if (kind === "wordmark") {
    ctx.fillStyle = inverse ? hex(palette, "primary") : hex(palette, "paper");
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = inverse ? hex(palette, "paper") : hex(palette, "primary");
  } else {
    ctx.fillStyle = hex(palette, "primary");
    if (text.length > 1) {
      ctx.beginPath();
      ctx.roundRect(16, 16, 368, 368, 72);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(200, 200, 184, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = hex(palette, "paper");
  }
  ctx.fillText(text, c.width / 2, c.height / 2 + 8);
  return new Promise((res) => c.toBlob(res, "image/png"));
}

export function IdentityResult({ out }: { out: IdentityOutput }) {
  const [paletteId, setPalette] = useState(out.pick.palette);
  const [fontId, setFont] = useState(out.pick.font);
  const [inverse, setInverse] = useState(false);
  const palette = out.palettes.find((p) => p.id === paletteId) ?? out.palettes[0];
  const font = out.fonts.find((f) => f.id === fontId) ?? out.fonts[0];
  const word = useMemo(() => wordmarkSvg(out.name, font, palette, inverse), [out.name, font, palette, inverse]);
  const mono = useMemo(() => monogramSvg(out.initials, font, palette), [out.initials, font, palette]);
  const file = out.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const exp = (what: string) => track("tool_saved", { kind: "identity", export: what });

  return (
    <div className="space-y-8">
      {out.fonts.map((f) => <link key={f.id} rel="stylesheet" href={f.cssUrl} precedence="default" />)}
      <div className="grid gap-3 lg:grid-cols-[1fr_260px]">
        <div className="ui-card flex min-h-56 items-center justify-center overflow-hidden p-6" style={{ background: inverse ? hex(palette, "primary") : hex(palette, "paper") }}>
          <span className="max-w-full break-words text-center leading-tight" style={{ fontFamily: `"${font.heading}", serif`, fontWeight: font.headingWeight, fontSize: "clamp(40px, 9vw, 88px)", color: inverse ? hex(palette, "paper") : hex(palette, "primary") }}>{out.name}</span>
        </div>
        <div className="ui-card flex items-center justify-center p-6">
          <div className="h-40 w-40" dangerouslySetInnerHTML={{ __html: mono.replace(/width="200" height="200"/, 'width="100%" height="100%"') }} />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <fieldset>
          <legend className="label-text">Palette · {out.mood}</legend>
          <div className="space-y-2">
            {out.palettes.map((p) => (
              <button key={p.id} type="button" aria-pressed={p.id === palette.id} onClick={() => setPalette(p.id)} className={`flex w-full items-center gap-3 rounded-[12px] border p-3 text-left transition-colors ${p.id === palette.id ? "border-brand bg-brand-soft/50" : "border-hair hover:border-fg/25"}`}>
                <span className="flex overflow-hidden rounded-[6px]">{p.swatches.map((s) => <span key={s.role} className="h-8 w-8" style={{ background: s.hex }} title={`${s.role} ${s.hex}`} />)}</span>
                <span className="text-sm font-semibold">{p.name}</span>
                <span className="ml-auto label text-xs text-muted">≥{Math.min(...Object.values(p.contrast)).toFixed(1)}:1</span>
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="label-text">Font pair (free, OFL licence)</legend>
          <div className="space-y-2">
            {out.fonts.map((f) => (
              <button key={f.id} type="button" aria-pressed={f.id === font.id} onClick={() => setFont(f.id)} className={`flex w-full flex-col rounded-[12px] border p-3 text-left transition-colors ${f.id === font.id ? "border-brand bg-brand-soft/50" : "border-hair hover:border-fg/25"}`}>
                <span style={{ fontFamily: `"${f.heading}", serif`, fontWeight: f.headingWeight }} className="text-[22px] leading-tight">{out.name}</span>
                <span style={{ fontFamily: `"${f.body}", sans-serif` }} className="text-sm text-muted">{f.heading} + {f.body} · {f.feel}</span>
              </button>
            ))}
          </div>
        </fieldset>
      </div>

      <div className="ui-card p-5">
        <p className="label-text">Colours</p>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {palette.swatches.map((s) => (
            <li key={s.role}>
              <span className="block h-14 rounded-[8px] border border-black/5" style={{ background: s.hex }} />
              <span className="mt-1 block text-xs font-semibold">{s.role}</span>
              <span className="label block text-xs text-muted">{s.hex.toUpperCase()}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-muted">Contrast checked to WCAG AA (4.5:1): text on paper {palette.contrast.inkOnPaper}:1, paper on primary {palette.contrast.paperOnPrimary}:1, text on accent {palette.contrast.inkOnAccent}:1.</p>
      </div>

      <div className="flex flex-wrap gap-2">
        <label className="tab cursor-pointer"><input type="checkbox" className="mr-1" checked={inverse} onChange={(e) => setInverse(e.target.checked)} /> Reverse wordmark</label>
        <button type="button" className="btn btn-sm btn-dark" onClick={() => (download(`${file}-wordmark.svg`, svgBlob(word)), exp("wordmark-svg"))}>Wordmark SVG</button>
        <button type="button" className="btn btn-sm btn-dark" onClick={async () => { const b = await pngOf("wordmark", out.name, font, palette, inverse); if (b) download(`${file}-wordmark.png`, b); exp("wordmark-png"); }}>Wordmark PNG</button>
        <button type="button" className="btn btn-sm btn-secondary" onClick={() => (download(`${file}-monogram.svg`, svgBlob(mono)), exp("monogram-svg"))}>Monogram SVG</button>
        <button type="button" className="btn btn-sm btn-secondary" onClick={async () => { const b = await pngOf("monogram", out.initials, font, palette, false); if (b) download(`${file}-monogram.png`, b); exp("monogram-png"); }}>Monogram PNG</button>
        <button type="button" className="btn btn-sm btn-secondary" onClick={() => { const url = URL.createObjectURL(svgBlob(brandSheetSvg(out, palette.id, font.id))); window.open(url, "_blank", "noopener"); exp("brand-sheet"); }}>Brand sheet ↗</button>
        <button type="button" className="btn btn-sm btn-secondary" onClick={() => (download(`${file}-brand-sheet.svg`, svgBlob(brandSheetSvg(out, palette.id, font.id))), exp("brand-sheet-svg"))}>Brand sheet SVG</button>
      </div>
      <p className="text-xs text-muted">A starting point, not a finished logo. Fonts load from Google Fonts and are free for commercial use under the SIL Open Font Licence.</p>
    </div>
  );
}
