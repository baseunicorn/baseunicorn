import Link from "next/link";
import { auth, authEnabled } from "@/lib/auth";
import { SITE, githubStars } from "@/lib/site";
import { Logo } from "./logo";
import { MobileMenu } from "./mobile-menu";

const NAV = [
  { href: "/#company", label: "Company" },
  { href: "/#steps", label: "How it works" },
  { href: "/#compare", label: "Compare" },
  { href: "/pricing", label: "Pricing" },
  { href: "/oss", label: "Open source" },
];

/** Sticky white bar with a hairline. `tone` is kept for older callers; both tones look the same now. */
export async function Header({ tone = "blue" }: { tone?: "blue" | "light"; dark?: boolean }) {
  const [stars, session] = await Promise.all([githubStars(), authEnabled() ? auth().catch(() => null) : Promise.resolve(null)]);
  const cta = session?.user ? { href: "/app", label: "My brands" } : { href: "/start", label: "Get Started" };
  return (
    <header className="sticky top-0 z-30 border-b border-line/80 bg-white/85 text-ink backdrop-blur-md supports-[backdrop-filter]:bg-white/75">
      <div className="mx-auto flex h-16 max-w-[1224px] items-center justify-between px-4 sm:px-8 xl:px-0">
        <div className="flex flex-1 items-center">
          <Link href="/" title="Home" className="flex items-center"><Logo /></Link>
        </div>
        <nav className="hidden items-center gap-6 lg:flex xl:gap-12">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="link text-[14px] font-medium text-ink-2 transition-colors hover:text-ink">
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="hidden flex-1 items-center justify-end gap-3 lg:flex">
          <a href={SITE.repoUrl} target="_blank" rel="noreferrer" aria-label="GitHub" className={`flex h-10 shrink-0 items-center gap-2 rounded-lg px-3 xl:px-5 text-sm font-semibold tracking-[0.02em] text-ink-2 transition-colors hover:bg-paper-3 hover:text-ink`}>
            <svg viewBox="0 0 16 16" className="h-4 w-4" fill="currentColor" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" /></svg>
            <span className="hidden xl:inline">{stars ? `Star · ${stars.toLocaleString()}` : "Star on GitHub"}</span>
          </a>
          <Link href={cta.href} className="btn btn-sm btn-ink">{cta.label} <span className="arrow">→</span></Link>
        </div>
        <MobileMenu items={NAV} cta={cta} tone={tone} />
      </div>
    </header>
  );
}
