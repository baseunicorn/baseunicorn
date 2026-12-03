import { Footer } from "./footer";
import { Header } from "./header";
import { Hl } from "./highlight";
import { PixelField } from "./pixels";

/** Inner page: white header, faint grey pixel field, centred mono headline with a highlighted phrase. */
export function PageHero({ lead, hl, tail, sub, align = "center", children }: { lead?: string; hl?: string; tail?: string; sub?: React.ReactNode; align?: "center" | "left"; children?: React.ReactNode }) {
  return (
    <section className="relative isolate overflow-hidden">
      <PixelField tone="light" seed={4} className="[mask-image:linear-gradient(to_bottom,#000_30%,transparent)]" />
      <div className={`wrap pb-12 pt-14 sm:pt-20 ${align === "center" ? "text-center" : ""}`}>
        <h1 className="display text-[34px] sm:text-[52px] leading-[1.05] text-ink/50 text-balance">
          {lead && <>{lead} </>}
          {hl && <Hl tone="dark"><span className="text-ink">{hl}</span></Hl>}
          {tail && <> {tail}</>}
        </h1>
        {sub && <p className={`mt-5 text-base leading-[1.6] text-ink/70 ${align === "center" ? "mx-auto max-w-xl" : "max-w-xl"}`}>{sub}</p>}
        {children}
      </div>
    </section>
  );
}

export function Shell({ children, footer = true }: { children: React.ReactNode; footer?: boolean }) {
  return (
    <>
      <Header tone="light" />
      <main className="flex-1">{children}</main>
      {footer && <Footer />}
    </>
  );
}

/** Blue banner with pixel corners — used under tables and card grids. */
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
        <div>
          <h3 className="display text-[26px] sm:text-[32px] leading-[1.1]">{title}</h3>
          {sub && <p className="mt-2 text-sm text-white/70">{sub}</p>}
        </div>
        {action}
      </div>
    </div>
  );
}
