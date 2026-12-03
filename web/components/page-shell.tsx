import { Footer } from "./footer";
import { Header } from "./header";
import { Hl } from "./highlight";
import { PixelField } from "./pixels";

/** Inner page hero: cursor-reactive dot field, aurora, headline with a signal-gradient phrase. */
export function PageHero({ lead, hl, tail, sub, align = "center", children }: { lead?: string; hl?: string; tail?: string; sub?: React.ReactNode; align?: "center" | "left"; children?: React.ReactNode }) {
  return (
    <section className="relative isolate overflow-hidden">
      <PixelField className="[mask-image:linear-gradient(to_bottom,#000_40%,transparent)]" />
      <div className={`wrap pb-14 pt-16 sm:pt-24 ${align === "center" ? "text-center" : ""}`}>
        <h1 className="display text-[36px] sm:text-[60px] leading-[1.02] text-ink/55 text-balance">
          {lead && <>{lead} </>}
          {hl && <Hl><span>{hl}</span></Hl>}
          {tail && <> {tail}</>}
        </h1>
        {sub && <p className={`mt-5 text-[17px] leading-[1.65] text-ink/60 ${align === "center" ? "mx-auto max-w-xl" : "max-w-xl"}`}>{sub}</p>}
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
    <div className="relative isolate overflow-hidden rounded-2xl border border-white/10 bg-[radial-gradient(80%_140%_at_0%_0%,rgba(139,123,255,0.22),transparent_60%),radial-gradient(60%_120%_at_100%_100%,rgba(62,230,255,0.12),transparent_60%)] text-white">
      <div className="relative flex flex-col gap-6 px-6 py-9 sm:flex-row sm:items-center sm:justify-between sm:px-10">
        <div>
          <h3 className="display text-[26px] sm:text-[34px] leading-[1.1]">{title}</h3>
          {sub && <p className="mt-2 text-sm text-white/55">{sub}</p>}
        </div>
        {action}
      </div>
    </div>
  );
}
