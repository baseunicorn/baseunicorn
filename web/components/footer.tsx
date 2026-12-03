import Link from "next/link";
import { SITE } from "@/lib/site";
import { Wordmark } from "./logo";
import { Subscribe } from "./subscribe";

const COLS: { h: string; l: [string, string][] }[] = [
  { h: "Product", l: [["Brand kit", "/start"], ["Brand audit", "/start/brand"], ["Pricing", "/pricing"], ["My brands", "/app"]] },
  { h: "Open source", l: [["Self-host", "/oss"], ["GitHub", SITE.repoUrl], ["Add a pack", "/oss#contribute"], ["Licences", `${SITE.repoUrl}/blob/main/docs/LICENSING.md`]] },
  { h: "Legal", l: [["Disclaimer", "/oss#disclaimer"], ["Privacy", "/oss#privacy"]] },
];
const link = "link text-[15px] text-ink-2 transition-colors hover:text-ink";

export function Footer() {
  return (
    <footer className="border-t border-line bg-paper-2 text-ink">
      <div className="mx-auto max-w-[1224px] px-4 pb-10 pt-16 sm:px-8 xl:px-0 lg:pt-20">
        <div className="grid gap-12 lg:grid-cols-[1fr_auto]">
          <div className="max-w-sm">
            <p className="display text-[30px] leading-[1.1]">Build notes, <em className="text-accent">once a fortnight.</em></p>
            <p className="mt-3 text-sm text-muted">What shipped, which packs were verified, and what we learned running brands on agents.</p>
            <div className="mt-6"><Subscribe /></div>
          </div>
          <nav className="grid grid-cols-2 gap-x-10 gap-y-10 sm:grid-cols-3 sm:gap-x-16">
            {COLS.map((c) => (
              <div key={c.h}>
                <p className="eyebrow text-muted">{c.h}</p>
                <ul className="mt-5 flex flex-col gap-3">
                  {c.l.map(([t, href]) => (
                    <li key={t}>{href.startsWith("http") ? <a href={href} target="_blank" rel="noreferrer" className={link}>{t}</a> : <Link href={href} className={link}>{t}</Link>}</li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>
        <div className="mt-20 border-t border-line pt-10"><Wordmark /></div>
        <div className="mt-10 flex flex-col gap-4 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Mogul OS contributors · MIT licence</p>
          <div className="flex flex-wrap items-center gap-6">
            <a className="link flex items-center gap-1.5 text-ink-2 hover:text-ink" href={SITE.repoUrl} target="_blank" rel="noreferrer">
              <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="currentColor" aria-hidden><path d="M8 0a8 8 0 0 0-2.53 15.59c.4.07.55-.17.55-.38v-1.49c-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.5 7.5 0 0 1 4 0c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48v2.2c0 .21.15.46.55.38A8 8 0 0 0 8 0Z" /></svg>
              {SITE.repo}
            </a>
            <span>Built in Bangalore</span>
            <span>Agents do · you decide</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
