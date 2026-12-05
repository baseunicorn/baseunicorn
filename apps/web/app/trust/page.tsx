import type { Metadata } from "next";
import Link from "next/link";
import { SHOPIFY_SCOPES } from "@baseunicorn/connectors/shopify/oauth";
import { Trace } from "@/components/kit/trace";
import { PageHero, SiteShell } from "@/components/page-shell";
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

const Dot = () => <span aria-hidden className="mt-[9px] size-1.5 shrink-0 rounded-full bg-brand" />;
const A = "font-medium text-brand underline decoration-brand/30 underline-offset-4 hover:decoration-brand";

export default function TrustPage() {
  const ndr = WORKFLOWS.find((w) => w.key === "logistics.ndr-recovery")!;
  return (
    <SiteShell>
      <PageHero kicker="Trust" title="Your tools, your call." grey="Here is exactly what we touch." sub="What we read, what we never do, and how a change happens. Only what is true in the code today." />
      <div className="wrap py-8 sm:py-12">
        <Block n="01" title="What we read">
          <p>Today we connect to Shopify. When you connect, Shopify shows you exactly this list before you agree:</p>
          <ul className="ui-card mt-6 divide-y divide-hair overflow-hidden">
            {SHOPIFY_SCOPES.map((s) => (
              <li key={s} className="grid gap-1 px-5 py-3.5 sm:grid-cols-[200px_minmax(0,1fr)] sm:gap-6">
                <code className="font-mono text-[13px] text-fg-2">{s}</code>
                <span className="text-fg">{SCOPE_WORDS[s] ?? s}</span>
              </li>
            ))}
          </ul>
          <p className="mt-5">Each other tool is added here when its connection ships, never before. See <Link href="/workflows" className={A}>which tools each job needs</Link>.</p>
        </Block>

        <Block n="02" title="What we never do">
          <ul className="space-y-3">{NEVER.map((x) => <li key={x} className="flex gap-3 text-fg"><Dot />{x}</li>)}</ul>
        </Block>

        <Block n="03" title="How a change happens">
          <p>Every job checks, drafts, waits for your approval, acts, then confirms the result in the tool it touched. A job that changes anything in your tools can&apos;t even be defined without saying how the result is checked: the code refuses it. Here is a failed delivery:</p>
          <div className="ui-card mt-6 p-5 sm:p-7"><Trace rows={traceOf(ndr.def.steps, ndr.steps)} /></div>
        </Block>

        <Block n="04" title="Where your data lives">
          <ul className="space-y-3 text-fg">
            <li className="flex gap-3"><Dot />Access keys for your tools are encrypted (AES-256-GCM) and never reach your browser or an AI model.</li>
            <li className="flex gap-3"><Dot />Every read is scoped to your brand. One brand can never see another&apos;s data.</li>
            <li className="flex gap-3"><Dot /><span>Prefer to keep everything yourself? <Link href="/oss" className={A}>Run it on your own server</Link>. The code is open, so you can read every line on <a href={SITE.repoUrl} target="_blank" rel="noreferrer" className={A}>GitHub</a>.</span></li>
          </ul>
        </Block>
      </div>
    </SiteShell>
  );
}

function Block({ n, title, children }: { n: string; title: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-5 border-t border-hair py-12 first:border-t-0 sm:py-16 lg:grid-cols-12 lg:gap-10">
      <div className="lg:col-span-4">
        <p className="kicker"><span className="text-brand">{n}</span></p>
        <h2 className="display mt-3 text-[28px] text-fg sm:text-[36px]">{title}</h2>
      </div>
      <div className="max-w-[720px] text-[16px] leading-relaxed text-fg-2 lg:col-span-8 lg:pt-8">{children}</div>
    </section>
  );
}
