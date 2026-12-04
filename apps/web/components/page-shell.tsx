import { Footer } from "./footer";
import { Header } from "./header";
import { JaaliBackdrop } from "./home/jaali-hero";

/**
 * Emerald top band shared by every inner page: the same header, pixel field, jaali rails and pixel
 * dissolve into white as the homepage hero, so the whole site reads as one place.
 */
export function HeroFrame({ children }: { seed?: number; crown?: boolean; children: React.ReactNode }) {
  return (
    <section className="relative isolate overflow-hidden bg-night text-white">
      <JaaliBackdrop />
      <div aria-hidden className="pointer-events-none absolute -top-40 left-1/2 -z-10 size-[800px] -translate-x-1/2 bg-[radial-gradient(closest-side,rgba(0,119,75,.45),transparent)]" />
      <Header tone="blue" />
      {children}
      <div aria-hidden className="h-px bg-gradient-to-r from-transparent via-[#ecc880]/60 to-transparent" />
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
          <h1 className="display text-[44px] leading-[1] text-white text-balance sm:text-[68px]">
            {lead && <>{lead} </>}
            {hl && <em>{hl}</em>}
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

/** Night banner with a gold edge — used under tables and card grids. */
export function Banner({ title, sub, action }: { title: string; sub?: string; action?: React.ReactNode }) {
  return (
    <div className="relative isolate overflow-hidden rounded-3xl bg-night text-white">
      <JaaliBackdrop />
      <div className="relative flex flex-col gap-6 px-6 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-10">
        <div>
          <h3 className="display text-[30px] leading-[1.05] sm:text-[38px]">{title}</h3>
          {sub && <p className="mt-2 max-w-xl text-sm text-white/90">{sub}</p>}
        </div>
        {action}
      </div>
    </div>
  );
}
