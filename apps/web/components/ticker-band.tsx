import { STACK, ToolMark } from "./brand-logo";
import { PixelBand, PixelField, Rails } from "./pixels";



/** Blue ticker strip framed by pixel bands — used between white sections on inner pages. */
export function TickerBand({ label = "Connectors we\u2019re building, Shopify first" }: { label?: string }) {
  return (
    <section className="relative isolate overflow-hidden">
      <PixelBand top="#ffffff" bottom="#00774b" seed={31} />
      <div className="relative isolate overflow-hidden bg-blue py-10 text-white">
        <PixelField seed={8} crown={false} />
        <Rails />
        <p className="text-center display text-lg">{label}</p>
        <div className="group/strip mt-8 overflow-hidden mask-fade-x">
          <div className="flex w-max animate-ticker [animation-direction:reverse] group-hover/strip:[animation-play-state:paused]">
            {[0, 1].map((k) => (
              <ul key={k} className="flex shrink-0" aria-hidden={k === 1}>
                {STACK.map((t) => <li key={t.name} className="flex h-12 shrink-0 items-center justify-center px-9 sm:px-12"><ToolMark tool={t} iconClass="h-6 w-6" className="display text-[22px] tracking-[-0.03em]" /></li>)}
              </ul>
            ))}
          </div>
        </div>
      </div>
      <PixelBand top="#00774b" bottom="#ffffff" seed={32} />
    </section>
  );
}
