import { Footer } from "./footer";
import { Header } from "./header";
import { HeroWords, ScrollProgress, Spotlight } from "./v4/fx";

/**
 * Inner page header band (docs/launch/DESIGN.md): warm paper, the shared light header, then the page's
 * own heading. Same feel as the home hero, at inner-page scale.
 */
export function HeroFrame({ children }: { children: React.ReactNode }) {
  return (
    <section className="forest relative text-white">
      <Header tone="blue" />
      {children}
    </section>
  );
}

type Legacy = { lead?: string; hl?: string; tail?: string; eyebrow?: string; align?: "center" | "left" };

/**
 * Left-aligned editorial header like the home hero: an optional mono kicker ("Free tool · 30 seconds"),
 * a sentence-case headline with an optional grey second half (two-tone, never italics), one grey line.
 */
export function PageHero(props: { kicker?: string; title?: string; grey?: string; sub?: React.ReactNode; children?: React.ReactNode; aside?: React.ReactNode } & Legacy) {
  const { sub, children, aside, grey } = props;
  // Older callers (the signed-in app's home) still pass lead/hl/eyebrow; they map onto the new shape.
  const kicker = props.kicker ?? props.eyebrow;
  const title = props.title ?? [props.lead, props.hl, props.tail].filter(Boolean).join(" ");
  return (
    <HeroFrame>
      <div className="wrap pb-16 pt-10 sm:pb-24 sm:pt-20">
        <div className={aside ? "grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-12 lg:items-end" : ""}>
          <div className={aside ? "lg:col-span-7" : "max-w-[860px]"}>
            {kicker && <p className="fig mb-5 flex items-center gap-2 text-white/55 sm:mb-7"><span className="size-1.5 rounded-full bg-signal" />{kicker}</p>}
            <h1 className="display text-balance text-[40px] text-white sm:text-[60px] lg:text-[72px]">
              <HeroWords text={title} />
              {grey && <span className="text-white/45"> <HeroWords text={grey} start={title.split(" ").length} /></span>}
            </h1>
            {sub && <div className="mt-5 max-w-[620px] text-pretty text-[17px] leading-relaxed text-white/70 sm:mt-6 sm:text-[18px]">{sub}</div>}
            {children}
          </div>
          {aside && <div className="animate-rise min-w-0 lg:col-span-5" style={{ animationDelay: "120ms" }}>{aside}</div>}
        </div>
      </div>
    </HeroFrame>
  );
}

/** Page wrapper for public pages. `.site` maps the legacy tokens onto the light system (globals.css). */
export function SiteShell({ children, footer = true }: { children: React.ReactNode; footer?: boolean }) {
  return (
    <div className="site flex flex-1 flex-col bg-white">
      <ScrollProgress />
      <Spotlight />
      <main className="flex-1">{children}</main>
      {footer && <Footer />}
    </div>
  );
}

/** Original wrapper, kept for the signed-in app's home (out of scope for the site pass). */
export function Shell({ children, footer = true }: { children: React.ReactNode; footer?: boolean }) {
  return (
    <>
      <main className="flex-1">{children}</main>
      {footer && <Footer />}
    </>
  );
}

/** Section heading used inside inner pages: mono kicker, display title, optional grey line. */
export function SectionHead({ n, name, title, sub, id, action }: { n?: string; name?: string; title: string; sub?: React.ReactNode; id?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
      <div className="max-w-[720px]">
        {(n || name) && <p className="kicker mb-4">{n && <span className="text-brand">{n}</span>}{n && name && <>&nbsp;&nbsp;</>}{name}</p>}
        <h2 id={id} className="display text-balance text-[30px] text-fg sm:text-[40px]">{title}</h2>
        {sub && <p className="mt-4 max-w-[560px] text-[16px] leading-relaxed text-fg-2 sm:text-[17px]">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

/** Emerald close band, like the home page's last section, at card scale. */
export function Banner({ title, sub, action }: { title: string; sub?: string; action?: React.ReactNode }) {
  return (
    <div className="rounded-[16px] bg-brand text-white">
      <div className="flex flex-col gap-6 px-6 py-8 sm:px-10 sm:py-10 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h3 className="display text-balance text-[26px] sm:text-[34px]">{title}</h3>
          {sub && <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-white/90">{sub}</p>}
        </div>
        {action}
      </div>
    </div>
  );
}
