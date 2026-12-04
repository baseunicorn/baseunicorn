import Link from "next/link";
import { Nubs } from "./highlight";
import { type Availability, StatusTag } from "./status";
import { WaitlistForm } from "./waitlist";

type Item = [string, string, Availability, string?];

const STARTING: Item[] = [
  ["Free brand kit", "Names, where every rupee goes, label rules with sources, factories to call and a 30-day plan", "live", "/start/idea"],
  ["Save it as your brand", "A free account keeps your kits and brands in one place", "live"],
  ["Name, domain and trademark check", "Name ideas, web address check and a first trademark search", "live", "/tools"],
  ["Basic identity", "Colours, fonts and a wordmark you can hand to a designer", "live", "/tools/brand-identity-generator"],
];

const SELLING: Item[] = [
  ["Store audit", "Paste your Shopify store or Amazon listing: listings, pricing and margin, label rules, returns risk, what to fix first", "live", "/audit"],
  ["Connect Shopify", "Agents keep a synced copy of your orders, stock and customers", "early"],
  ["Morning brief and one approvals inbox", "Yesterday in five lines, and every decision that needs you", "early"],
  ["Ops agents", "Customer support, shipping and returns (RTO), stock, finance and ads", "early"],
];

function List({ items }: { items: Item[] }) {
  return (
    <ul className="flex flex-col">
      {items.map(([t, d, s, href]) => (
        <li key={t} className="flex flex-col gap-2 border-b border-line py-4 last:border-b-0 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
          <div className="min-w-0">
            <p className="display text-[17px] leading-[1.3] text-ink">{href ? <Link href={href} className="underline decoration-ink/20 underline-offset-4 hover:decoration-ink">{t} →</Link> : t}</p>
            <p className="mt-1 text-sm leading-[1.5] text-ink/60">{d}</p>
          </div>
          <StatusTag s={s} className="self-start" />
        </li>
      ))}
    </ul>
  );
}

/** The two personas (ARCHITECTURE §1.3): aspiring founders get free tools; live brands get the ops agents. */
export function TwoPaths() {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="hatch-card">
        <div className="hatch-face flex h-full flex-col border border-line bg-white p-5 sm:p-8">
          <p className="label text-sm text-ink/40">STARTING A BRAND</p>
          <h3 className="mt-3 display text-[28px] sm:text-[32px] leading-[1.15] tracking-[-0.03em] text-ink">Shape the idea before you spend</h3>
          <div className="mt-6 flex-1"><List items={STARTING} /></div>
          <Link href="/start/idea" className="btn btn-ink mt-6 self-start">Get my free brand kit →</Link>
        </div>
      </div>
      <div className="hatch-card">
        <div className="hatch-face relative flex h-full flex-col border border-ink bg-white p-5 sm:p-8">
          <Nubs />
          <p className="label text-sm text-ink/40">ALREADY SELLING</p>
          <h3 className="mt-3 display text-[28px] sm:text-[32px] leading-[1.15] tracking-[-0.03em] text-ink">Hand the daily work to your teams</h3>
          <div className="mt-6 flex-1"><List items={SELLING} /></div>
          <div className="mt-6">
            <div className="mb-4 flex flex-wrap gap-3"><Link href="/audit" className="btn btn-ink">Audit my store, free →</Link></div>
            <p className="mb-3 text-sm text-ink/70">The agents that run your store open to a small group of live brands first. Leave your email and we&apos;ll invite you.</p>
            <WaitlistForm plan="starter" currency="INR" autoFocus={false} cta="Get early access" done="You're on the early-access list. We'll email you." source="home-already-selling" />
          </div>
        </div>
      </div>
    </div>
  );
}
