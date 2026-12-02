import Link from "next/link";
import { auth, authEnabled } from "@/lib/auth";
import { SITE, githubStars } from "@/lib/site";
import { Logo } from "./logo";

const NAV = [
  { href: "/#how", label: "How it works" },
  { href: "/#departments", label: "Departments" },
  { href: "/#packs", label: "Packs" },
  { href: "/pricing", label: "Pricing" },
  { href: "/oss", label: "Open source" },
];

export async function Header({ dark = false }: { dark?: boolean }) {
  const [stars, session] = await Promise.all([githubStars(), authEnabled() ? auth().catch(() => null) : Promise.resolve(null)]);
  return (
    <header className={`sticky top-0 z-40 backdrop-blur-md ${dark ? "bg-ink/80 text-paper border-b border-line-dark" : "bg-paper/85 text-ink border-b border-line"}`}>
      <div className="container-x flex h-16 items-center justify-between gap-4">
        <Link href="/" aria-label="Mogul OS home">
          <Logo dark={dark} />
        </Link>
        <nav className="hidden lg:flex items-center gap-7 text-sm">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="opacity-75 hover:opacity-100 transition-opacity">
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <a href={SITE.repoUrl} target="_blank" rel="noreferrer" className={`hidden sm:inline-flex chip ${dark ? "border-line-dark" : ""} hover:border-current`}>
            <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="currentColor" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/></svg>
            {stars !== null ? `★ ${stars.toLocaleString()}` : "Star"}
          </a>
          {session?.user ? (
            <Link href="/app" className={`btn ${dark ? "btn-ghost" : "btn-ink"} !py-2.5 !px-4 text-sm`}>My brands</Link>
          ) : (
            <Link href="/start" className="btn btn-saffron !py-2.5 !px-4 text-sm">
              Get your brand kit
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
