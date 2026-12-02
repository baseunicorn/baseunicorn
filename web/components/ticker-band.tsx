import { PixelBand, PixelField, Rails } from "./pixels";

const TOOLS = ["Shopify", "Razorpay", "Meta Ads", "Google Ads", "Shiprocket", "Amazon", "Flipkart", "Blinkit", "Zepto", "WhatsApp", "PostHog", "Paperclip", "ONDC", "FoSCoS"];

/** Blue ticker strip framed by pixel bands — used between white sections on inner pages. */
export function TickerBand({ label = "Plugs into the stack you already run" }: { label?: string }) {
  return (
    <section className="relative isolate overflow-hidden">
      <PixelBand top="#ffffff" bottom="#1230f2" seed={31} />
      <div className="relative isolate overflow-hidden bg-blue py-10 text-white">
        <PixelField seed={8} crown={false} />
        <Rails />
        <p className="text-center display text-lg">{label}</p>
        <div className="group/strip mt-8 overflow-hidden mask-fade-x">
          <div className="flex w-max animate-ticker [animation-direction:reverse] group-hover/strip:[animation-play-state:paused]">
            {[0, 1].map((k) => (
              <ul key={k} className="flex shrink-0" aria-hidden={k === 1}>
                {TOOLS.map((t) => <li key={t} className="flex h-12 w-[200px] shrink-0 items-center justify-center display text-[22px] tracking-[-0.03em] sm:w-[240px]">{t}</li>)}
              </ul>
            ))}
          </div>
        </div>
      </div>
      <PixelBand top="#1230f2" bottom="#ffffff" seed={32} />
    </section>
  );
}
