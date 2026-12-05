import Link from "next/link";
import { auth, authEnabled } from "@/lib/auth";
import { SITE, githubStars } from "@/lib/site";
import { Logo } from "./logo";
import { HeaderBar } from "./header-bar";
import { MobileMenu } from "./mobile-menu";

const NAV = [
  { href: "/#how", label: "How it works" },
  { href: "/#teams", label: "Teams" },
  { href: "/workflows", label: "Jobs" },
  { href: "/tools", label: "Free tools" },
  { href: "/pricing", label: "Pricing" },
  { href: "/oss", label: "Open source" },
];

/** tone="blue": transparent over a blue hero (white text). tone="light": white bar with ink text. */
export async function Header({ tone = "blue", floating = false }: { tone?: "blue" | "light"; dark?: boolean; floating?: boolean }) {
  const [stars, session] = await Promise.all([githubStars(), authEnabled() ? auth().catch(() => null) : Promise.resolve(null)]);
  const blue = tone === "blue";
  const cta = session?.user ? { href: "/app", label: "My brands" } : { href: "/#early-access", label: "Get early access" };
  return (
    <HeaderBar floating={floating} light={!blue}>
      <div className="mx-auto flex h-[76px] max-w-[1224px] items-center justify-between px-4 sm:px-8 xl:px-0">
        <div className="flex flex-1 items-center">
          <Link href="/" title="Home" className="flex items-center"><Logo /></Link>
        </div>
        <nav className="hidden items-center gap-5 lg:flex xl:gap-8">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className={`text-sm font-medium tracking-[0.02em] transition-colors ${blue ? "text-white/90 hover:text-white" : "text-ink/80 hover:text-ink"}`}>
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="hidden flex-1 items-center justify-end gap-3 lg:flex">
          <a href={SITE.repoUrl} target="_blank" rel="noreferrer" aria-label="GitHub" className={`flex h-10 shrink-0 items-center gap-2 px-3 xl:px-5 text-sm font-semibold tracking-[0.02em] ${blue ? "hover:bg-white/10" : "hover:bg-ink/5"}`}>
            <svg viewBox="0 0 16 16" className="h-4 w-4" fill="currentColor" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" /></svg>
            <span className="hidden xl:inline">{stars ? stars.toLocaleString() : "GitHub"}</span>
          </a>
          <Link href={cta.href} className={`btn btn-sm ${blue ? "btn-signal" : "btn-ink"}`}>{cta.label}</Link>
        </div>
        <MobileMenu items={NAV} cta={cta} tone={tone} />
      </div>
    </HeaderBar>
  );
}
