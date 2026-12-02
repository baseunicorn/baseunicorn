import Link from "next/link";
import { SITE } from "@/lib/site";
import { Logo } from "./logo";

export function Footer() {
  return (
    <footer className="bg-ink text-paper relative overflow-hidden">
      <div className="container-x relative z-10 py-14 grid gap-10 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="space-y-4">
          <Logo dark />
          <p className="text-muted-dark text-sm max-w-xs">{SITE.description}</p>
          <p className="eyebrow text-muted-dark">Built in Bangalore · MIT · Playbook CC BY-SA 4.0</p>
        </div>
        {[
          { h: "Product", l: [["Brand kit", "/start"], ["Pricing", "/pricing"], ["My brands", "/app"]] },
          { h: "Open source", l: [["Self-host", "/oss"], ["GitHub", SITE.repoUrl], ["Add a pack", "/oss#contribute"]] },
          { h: "Fine print", l: [["Not legal, tax or regulatory advice", "/oss#disclaimer"], ["Licences", `${SITE.repoUrl}/blob/main/docs/LICENSING.md`]] },
        ].map((col) => (
          <div key={col.h}>
            <div className="eyebrow text-muted-dark mb-3">{col.h}</div>
            <ul className="space-y-2 text-sm">
              {col.l.map(([t, href]) => (
                <li key={t}>
                  {href.startsWith("http") ? <a href={href} target="_blank" rel="noreferrer" className="hover:text-saffron">{t}</a> : <Link href={href} className="hover:text-saffron">{t}</Link>}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-line-dark relative z-10 bg-ink/60 backdrop-blur-[2px]">
        <div className="container-x py-5 flex flex-col sm:flex-row gap-2 justify-between text-xs text-muted-dark font-mono">
          <span>© {new Date().getFullYear()} Mogul OS contributors</span>
          <span>Agents prepare the work. Humans decide.</span>
        </div>
      </div>
      <div aria-hidden className="pointer-events-none select-none absolute bottom-6 right-0 display text-[18vw] leading-none text-ink-3 whitespace-nowrap">mogul</div>
    </footer>
  );
}
