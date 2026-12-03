import { ToolMark, type Tool } from "./brand-logo";

const TOOLS: Tool[] = [
  { name: "Shopify", slug: "shopify" }, { name: "Razorpay", slug: "razorpay" }, { name: "Meta Ads", slug: "meta" }, { name: "Google Ads", slug: "googleads" },
  { name: "Shiprocket", generic: "box" }, { name: "Amazon", generic: "bag" }, { name: "Flipkart", generic: "bag" }, { name: "Blinkit", generic: "bolt" },
  { name: "Zepto", generic: "bolt" }, { name: "WhatsApp", slug: "whatsapp" }, { name: "PostHog", slug: "posthog" }, { name: "Paperclip", generic: "clip" },
  { name: "ONDC", generic: "grid" }, { name: "FoSCoS", generic: "shield" },
];

/** Logo ticker on a warm band — used between sections on inner pages. */
export function TickerBand({ label = "Plugs into the stack you already run" }: { label?: string }) {
  return (
    <section className="band">
      <div className="py-10 text-ink">
        <p className="text-center eyebrow text-muted">{label}</p>
        <div className="group/strip mt-8 overflow-hidden mask-fade-x">
          <div className="flex w-max animate-ticker [animation-direction:reverse] group-hover/strip:[animation-play-state:paused]">
            {[0, 1].map((k) => (
              <ul key={k} className="flex shrink-0" aria-hidden={k === 1}>
                {TOOLS.map((t) => <li key={t.name} className="flex h-12 shrink-0 items-center px-8 sm:px-11"><ToolMark tool={t} iconClass="h-[18px] w-[18px]" className="text-[15px] font-semibold tracking-[-0.01em] text-ink/45 transition-colors duration-300 hover:text-ink" /></li>)}
              </ul>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
