import { Footer } from "./footer";
import { Header } from "./header";
import { Hl } from "./highlight";
import { PixelBand, PixelField, Rails } from "./pixels";

/**
 * Emerald top band shared by every inner page: the same header, pixel field, jaali rails and pixel
 * dissolve into white as the homepage hero, so the whole site reads as one place.
 */
export function HeroFrame({ seed = 4, crown = true, children }: { seed?: number; crown?: boolean; children: React.ReactNode }) {
  return (
    <section className="relative isolate overflow-hidden bg-blue text-white">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-20 bg-[radial-gradient(60%_80%_at_12%_8%,#005c3a_0%,#005c3a_40%,transparent_100%)]" />
      <PixelField seed={seed} crown={crown} />
      <Rails />
      <Header tone="blue" />
      {children}
      <PixelBand top="#00774b" bottom="#ffffff" seed={seed + 20} />
    </section>
  );
}

/** Inner page hero: emerald band, mono headline with one highlighted phrase, short sub-line. */
export function PageHero({ lead, hl, tail, sub, eyebrow, align = "center", seed, children }: { lead?: string; hl?: string; tail?: string; sub?: React.ReactNode; eyebrow?: string; align?: "center" | "left"; seed?: number; children?: React.ReactNode }) {
  const center = align === "center";
  return (
    <HeroFrame seed={seed}>
      <div className={`wrap pb-10 pt-12 sm:pb-14 sm:pt-20 ${center ? "text-center" : ""}`}>
        <div data-quiet className={center ? "mx-auto max-w-3xl" : "max-w-3xl"}>
          {eyebrow && <p className="label mb-5 text-sm uppercase text-white/90">{eyebrow}</p>}
          <h1 className="display text-[34px] sm:text-[52px] leading-[1.05] tracking-[-0.03em] text-white/75 text-balance">
            {lead && <>{lead} </>}
            {hl && <Hl><span className="text-white">{hl}</span></Hl>}
            {tail && <> {tail}</>}
          </h1>
          {sub && <div className={`mt-5 text-base leading-[1.6] text-white/95 sm:text-lg ${center ? "mx-auto max-w-xl" : "max-w-xl"}`}>{sub}</div>}
          {children}
        </div>
      </div>
    </HeroFrame>
  );
}

/** Page wrapper. The header lives inside each page's emerald hero (PageHero / HeroFrame). */
export function Shell({ children, footer = true }: { children: React.ReactNode; footer?: boolean }) {
  return (
    <>
      <main className="flex-1">{children}</main>
      {footer && <Footer />}
    </>
  );
}

/** Emerald banner with pixel corners — used under tables and card grids. */
export function Banner({ title, sub, action }: { title: string; sub?: string; action?: React.ReactNode }) {
  const px = (cells: string[], cls: string) => (
    <svg aria-hidden viewBox="0 0 5 5" className={`absolute h-[60px] w-[60px] text-white ${cls}`} shapeRendering="crispEdges">
      {cells.map((p) => { const [x, y] = p.split(",").map(Number); return <rect key={p} x={x} y={y} width="1" height="1" fill="currentColor" />; })}
    </svg>
  );
  return (
    <div className="relative isolate overflow-hidden bg-blue text-white">
      <PixelField seed={5} crown={false} cell={6} />
      {px(["0,0", "1,0", "0,1", "0,2", "2,1"], "left-0 top-0")}
      {px(["4,1", "4,2", "3,2", "4,3", "2,3", "3,4", "4,4"], "bottom-0 right-0")}
      <div className="relative flex flex-col gap-6 px-6 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-10">
        <div data-quiet>
          <h3 className="display text-[26px] sm:text-[32px] leading-[1.1]">{title}</h3>
          {sub && <p className="mt-2 text-sm text-white/90">{sub}</p>}
        </div>
        {action}
      </div>
    </div>
  );
}
