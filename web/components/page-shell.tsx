import { Footer } from "./footer";
import { Header } from "./header";
import { Hl } from "./highlight";
import { PixelField } from "./pixels";

/** Inner page hero: dot-grid paper, serif headline with one italic accent phrase. */
export function PageHero({ lead, hl, tail, sub, align = "center", children }: { lead?: string; hl?: string; tail?: string; sub?: React.ReactNode; align?: "center" | "left"; children?: React.ReactNode }) {
  return (
    <section className="relative isolate overflow-hidden">
      <PixelField className="[mask-image:radial-gradient(ellipse_60%_80%_at_50%_30%,#000_10%,transparent_75%)]" />
      <div className={`wrap pb-14 pt-16 sm:pt-24 ${align === "center" ? "text-center" : ""}`}>
        <h1 className="display text-[44px] sm:text-[72px] leading-[0.98] text-ink text-balance">
          {lead && <>{lead} </>}
          {hl && <Hl><span>{hl}</span></Hl>}
          {tail && <> {tail}</>}
        </h1>
        {sub && <p className={`mt-5 text-[17px] leading-[1.65] text-ink-2 ${align === "center" ? "mx-auto max-w-xl" : "max-w-xl"}`}>{sub}</p>}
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

/** Glowing call-to-action banner — used under tables and card grids. */
export function Banner({ title, sub, action }: { title: string; sub?: string; action?: React.ReactNode }) {
  return (
    <div className="relative isolate overflow-hidden rounded-2xl border border-line bg-paper-2 text-ink">
      <div className="relative flex flex-col gap-6 px-6 py-9 sm:flex-row sm:items-center sm:justify-between sm:px-10">
        <div>
          <h3 className="display text-[26px] sm:text-[34px] leading-[1.1]">{title}</h3>
          {sub && <p className="mt-2 text-sm text-ink-2">{sub}</p>}
        </div>
        {action}
      </div>
    </div>
  );
}
