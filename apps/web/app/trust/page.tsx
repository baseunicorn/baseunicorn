import type { Metadata } from "next";
import Link from "next/link";
import { SHOPIFY_SCOPES } from "@baseunicorn/connectors/shopify/oauth";
import { Trace } from "@/components/kit/trace";
import { PageHero, Shell } from "@/components/page-shell";
import { traceOf } from "@/lib/availability";
import { SITE } from "@/lib/site";
import { WORKFLOWS } from "@/lib/workflow-copy";

export const metadata: Metadata = {
  title: "Trust: what we read, what we never do",
  description: "What BaseUnicorn reads from your tools, what it never does, how a change happens, and where your data lives. Only what is true in the code today.",
  alternates: { canonical: "/trust" },
};

/** Plain words for each Shopify scope we request. Read from the connector, so the list can't drift. */
const SCOPE_WORDS: Record<string, string> = {
  read_products: "Read your products",
  write_products: "Change a product or price, only after you approve",
  read_inventory: "Read stock levels",
  read_locations: "Read your warehouse locations",
  read_orders: "Read orders",
  read_customers: "Read customers",
  read_fulfillments: "Read shipments",
  read_discounts: "Read discounts",
  write_discounts: "Create a discount, only after you approve",
};

const NEVER = [
  "Ask for your passwords or one-time codes.",
  "Log in to a portal pretending to be you, or scrape a site against its terms.",
  "Send a message, spend money, change a price or place an order without your yes.",
  "Sell your data.",
];

export default function TrustPage() {
  const ndr = WORKFLOWS.find((w) => w.key === "logistics.ndr-recovery")!;
  return (
    <Shell>
      <PageHero lead="Your Tools," hl="Your Call" sub="What we read, what we never do, and how a change happens. Only what is true in the code today." />
      <div className="wrap max-w-[880px] pb-24 pt-8">
        <Block n="01" title="What we read">
          <p>Today we connect to Shopify. When you connect, Shopify shows you exactly this list before you agree:</p>
          <ul className="mt-4 border-t border-line">
            {SHOPIFY_SCOPES.map((s) => (
              <li key={s} className="grid gap-1 border-b border-line py-3 sm:grid-cols-[200px_minmax(0,1fr)]">
                <code className="label text-[13px] text-ink/70">{s}</code>
                <span>{SCOPE_WORDS[s] ?? s}</span>
              </li>
            ))}
          </ul>
          <p className="mt-4">Each other tool is added here when its connection ships, never before. See <Link href="/workflows" className="underline underline-offset-4">which tools each workflow needs</Link>.</p>
        </Block>

        <Block n="02" title="What we never do">
          <ul className="space-y-2">{NEVER.map((x) => <li key={x} className="flex gap-3"><span aria-hidden className="mt-[9px] size-1.5 shrink-0 bg-ink" />{x}</li>)}</ul>
        </Block>

        <Block n="03" title="How a change happens">
          <p>Every workflow checks, drafts, waits for your approval, acts, then confirms the result in the tool it touched. A workflow that changes anything in your tools can&apos;t even be defined without saying how the result is checked: the code refuses it. Here is a failed delivery:</p>
          <div className="mt-6"><Trace rows={traceOf(ndr.def.steps, ndr.steps)} /></div>
        </Block>

        <Block n="04" title="Where your data lives">
          <ul className="space-y-2">
            <li className="flex gap-3"><span aria-hidden className="mt-[9px] size-1.5 shrink-0 bg-ink" />Access tokens for your tools are encrypted (AES-256-GCM) and never reach your browser or an AI model.</li>
            <li className="flex gap-3"><span aria-hidden className="mt-[9px] size-1.5 shrink-0 bg-ink" />Every read is scoped to your brand. One brand can never see another&apos;s data.</li>
            <li className="flex gap-3"><span aria-hidden className="mt-[9px] size-1.5 shrink-0 bg-ink" />Prefer to keep everything yourself? <Link href="/oss" className="underline underline-offset-4">Run it on your own server</Link>. The code is open, so you can read every line on <a href={SITE.repoUrl} target="_blank" rel="noreferrer" className="underline underline-offset-4">GitHub</a>.</li>
          </ul>
        </Block>
      </div>
    </Shell>
  );
}

function Block({ n, title, children }: { n: string; title: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-4 border-t border-ink py-10 sm:grid-cols-[120px_minmax(0,1fr)] sm:gap-8">
      <p className="label text-sm text-ink/70">{n}</p>
      <div>
        <h2 className="display text-[28px] tracking-[-0.03em] sm:text-[32px]">{title}</h2>
        <div className="mt-4 text-base leading-[1.6] text-ink/80">{children}</div>
      </div>
    </section>
  );
}
