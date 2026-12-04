import Link from "next/link";
import { SITE } from "@/lib/site";
import { Wordmark } from "./logo";
import { Subscribe } from "./subscribe";

const COLS: { h: string; l: [string, string][] }[] = [
  { h: "Product", l: [["Workflows", "/workflows"], ["Early access", "/#early-access"], ["Pricing", "/pricing"], ["Trust", "/trust"], ["My brands", "/app"]] },
  { h: "Free", l: [["Leak check", "/leak-check"], ["Store audit", "/audit"], ["Brand kit", "/start/idea"], ["All free tools", "/tools"]] },
  { h: "Open source", l: [["Self-host", "/oss"], ["GitHub", SITE.repoUrl], ["Contribute", "/oss#contribute"], ["Licences", `${SITE.repoUrl}/blob/main/docs/LICENSING.md`]] },
  { h: "Legal", l: [["Disclaimer", "/oss#disclaimer"], ["Privacy", "/oss#privacy"]] },
];
const link = "display text-lg leading-[1.5] text-white/90 transition-colors hover:text-white";

export function Footer() {
  return (
    <footer className="bg-ink text-white">
      <div className="mx-auto max-w-[1224px] px-4 pb-12 pt-16 sm:px-8 xl:px-0 lg:pb-[52px] lg:pt-[60px]">
        <div className="grid gap-12 lg:grid-cols-[1fr_auto]">
          <div>
            <p className="display text-lg leading-[1.5]">GitHub</p>
            <a className="mt-3 flex items-center gap-2 display text-lg leading-[1.5] hover:text-white/90" href={SITE.repoUrl} target="_blank" rel="noreferrer">
              <svg viewBox="0 0 16 16" className="h-4 w-4" fill="currentColor" aria-hidden><path d="M8 0a8 8 0 0 0-2.53 15.59c.4.07.55-.17.55-.38v-1.49c-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.5 7.5 0 0 1 4 0c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48v2.2c0 .21.15.46.55.38A8 8 0 0 0 8 0Z" /></svg>
              {SITE.repo}
            </a>
            <p className="display text-lg leading-[1.5] mt-10">Subscribe to build notes</p>
            <div className="mt-3"><Subscribe /></div>
          </div>
          <nav className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-4 lg:gap-x-12">
            {COLS.map((c) => (
              <div key={c.h}>
                <p className="display text-lg leading-[1.5]">{c.h}</p>
                <ul className="mt-5 flex flex-col gap-4">
                  {c.l.map(([t, href]) => (
                    <li key={t}>{href.startsWith("http") ? <a href={href} target="_blank" rel="noreferrer" className={link}>{t}</a> : <Link href={href} className={link}>{t}</Link>}</li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>
        <div className="mt-24"><Wordmark /></div>
        <div className="mt-16 flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="display text-lg leading-[1.5] text-white/90">© {new Date().getFullYear()} BaseUnicorn contributors · MIT</p>
          <div className="flex flex-wrap items-center gap-9">
            <span className="display text-lg leading-[1.5] text-white/90">Built in Bangalore</span>
            <span className="display text-lg leading-[1.5] text-white/90">Your tools stay · You decide</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
