import { Footer } from "./footer";
import { Header } from "./header";

/**
 * Emerald top band shared by every inner page: the same header, pixel field, jaali rails and pixel
 * dissolve into white as the homepage hero, so the whole site reads as one place.
 */
export function HeroFrame({ children }: { seed?: number; crown?: boolean; children: React.ReactNode }) {
  return (
    <section className="relative isolate bg-white text-fg">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[420px] bg-[radial-gradient(60%_70%_at_50%_0%,#e6f4ee,transparent)]" />
      <Header tone="light" />
      {children}
    </section>
  );
}

/** Inner page hero: emerald band, mono headline with one highlighted phrase, short sub-line. */
export function PageHero({ lead, hl, tail, sub, eyebrow, align = "center", seed, children }: { lead?: string; hl?: string; tail?: string; sub?: React.ReactNode; eyebrow?: string; align?: "center" | "left"; seed?: number; children?: React.ReactNode }) {
  const center = align === "center";
  return (
    <HeroFrame seed={seed}>
      <div className={`wrap pb-16 pt-14 sm:pb-20 sm:pt-24 ${center ? "text-center" : ""}`}>
        <div data-quiet className={center ? "mx-auto max-w-3xl" : "max-w-3xl"}>
          {eyebrow && <p className="pill mb-6">{eyebrow}</p>}
          <h1 className="display text-[40px] text-fg text-balance sm:text-[60px]">
            {lead && <>{lead} </>}
            {hl && <span className="text-brand">{hl}</span>}
            {tail && <> {tail}</>}
          </h1>
          {sub && <div className={`mt-5 text-[17px] leading-[1.6] text-fg-2 sm:text-lg ${center ? "mx-auto max-w-xl" : "max-w-xl"}`}>{sub}</div>}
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

/** Brand banner — used under tables and card grids. */
export function Banner({ title, sub, action }: { title: string; sub?: string; action?: React.ReactNode }) {
  return (
    <div className="relative overflow-hidden rounded-[16px] bg-brand text-white">
      <div className="relative flex flex-col gap-6 px-6 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-10">
        <div>
          <h3 className="display text-[28px] sm:text-[34px]">{title}</h3>
          {sub && <p className="mt-2 max-w-xl text-[15px] text-white/90">{sub}</p>}
        </div>
        {action}
      </div>
    </div>
  );
}
