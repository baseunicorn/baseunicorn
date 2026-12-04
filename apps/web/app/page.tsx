import Link from "next/link";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { Approvals } from "@/components/kit/approvals";
import { EarlyAccess } from "@/components/kit/early-access";
import { Estimate } from "@/components/kit/estimate";
import { Phone } from "@/components/kit/phone";
import { TabsScene } from "@/components/kit/tabs-scene";
import { PixelField } from "@/components/pixels";

/**
 * Home: one founder's night and the morning after, in five moments (docs/launch/MARKETING_SITE_V2.md).
 * One action (early access), one quiet second door (leak check), one interaction (approve).
 */
const TOOLS = ["Shopify", "Shiprocket", "Razorpay", "Zoho", "Meta"];

const when = "label text-[15px] tracking-[-0.02em] text-ink/70";
const h2 = "display mt-4 text-[40px] leading-[0.98] tracking-[-0.045em] sm:text-[56px] lg:text-[72px]";
const caption = "mt-6 max-w-[520px] text-lg leading-[1.55] text-ink/70 sm:text-xl";

function Emerald({ seed, children, className = "" }: { seed: number; children: React.ReactNode; className?: string }) {
  return (
    <section className={`relative isolate overflow-hidden bg-blue text-white ${className}`}>
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-20 bg-[radial-gradient(70%_90%_at_10%_0%,#005c3a_0%,transparent_70%)]" />
      <PixelField seed={seed} crown={false} lens={false} />
      {children}
    </section>
  );
}

export default function Home() {
  return (
    <>
      <main className="flex-1">
        {/* 1 · Hero */}
        <Emerald seed={7}>
          <Header tone="blue" />
          <div className="wrap grid grid-cols-[minmax(0,1fr)] items-center gap-16 pb-24 pt-10 lg:grid-cols-[minmax(0,1fr)_340px] lg:pb-[120px] lg:pt-[72px]">
            <div data-quiet>
              <p className="label text-[14px] tracking-[-0.04em] text-white/90 sm:text-[22px] sm:tracking-[-0.03em]">
                {TOOLS.map((t) => <span key={t} className="whitespace-nowrap">{t}. </span>)}
              </p>
              <h1 className="display mt-5 text-[46px] leading-[0.98] tracking-[-0.045em] sm:text-[72px] lg:text-[88px]">
                Finally,<br />one business.
              </h1>
              <p className="mt-7 max-w-[460px] text-lg leading-[1.5] sm:text-xl">BaseUnicorn does the work between your tools. You just say yes.</p>
              <div className="mt-11 flex flex-wrap items-center gap-x-7 gap-y-5">
                <Link href="#early-access" className="btn btn-white btn-lg">Get early access</Link>
                <Link href="/leak-check" className="text-base font-semibold underline decoration-white/50 underline-offset-[5px] hover:decoration-white">See what you&apos;re leaking →</Link>
              </div>
              <p className="mt-14 label text-[13px] text-white/90">For Indian D2C brands · Open source · In early access</p>
            </div>
            <Phone className="justify-self-center lg:justify-self-end" />
          </div>
        </Emerald>

        {/* 2 · The night */}
        <section className="py-24 lg:py-40">
          <div className="wrap">
            <p className={when}>11:47 pm</p>
            <h2 className={h2}>You are the<br />integration layer.</h2>
            <p className={caption}>Six tabs. Four exports. One spreadsheet that never quite adds up.</p>
            <div className="mt-12 lg:mt-[72px]"><TabsScene /></div>
          </div>
        </section>

        {/* 3 · The morning */}
        <section className="bg-[#f6f6f4] py-24 lg:py-40">
          <div className="wrap">
            <p className={when}>8:00 am</p>
            <h2 className={h2}>One screen.<br />Three decisions.</h2>
            <p className={caption}>The checking, matching and drafting happened overnight. Try it.</p>
            <div className="mt-12 max-w-[820px] lg:mt-[72px]"><Approvals /></div>
          </div>
        </section>

        {/* 4 · The honest number */}
        <section className="py-24 lg:py-40">
          <div className="wrap text-center">
            <h2 className={`${h2} mx-auto max-w-[900px]`}>When we&apos;re not sure, we say so.</h2>
            <div className="mt-14 lg:mt-[88px]">
              <Estimate value="₹38,200" label="Yesterday's profit after ads" reason="Packaging cost is missing for 2 SKUs. Add it, and this number turns ✓." />
            </div>
          </div>
        </section>

        {/* 5 · Close */}
        <Emerald seed={13}>
          <div id="early-access" className="wrap scroll-mt-4 pb-16 pt-24 lg:pt-44">
            <h2 data-quiet className="display text-center text-[40px] leading-[0.98] tracking-[-0.045em] sm:text-[56px] lg:text-[72px]">
              Your tools stay.<br />The busywork goes.
            </h2>
            <p data-quiet className="mx-auto mt-6 max-w-[480px] text-center text-lg">We&apos;re inviting live Shopify brands in small groups.</p>
            <div className="mx-auto mt-12 max-w-[640px] text-ink"><EarlyAccess source="home" /></div>
            <nav aria-label="More" className="mt-20 flex flex-col items-center gap-x-11 gap-y-4 text-[15px] font-medium sm:flex-row sm:justify-center lg:mt-28">
              <Link href="/tools" className="hover:underline hover:underline-offset-4">Starting a brand? Free tools →</Link>
              <Link href="/oss" className="hover:underline hover:underline-offset-4">Run it yourself →</Link>
              <Link href="/pricing" className="hover:underline hover:underline-offset-4">Pricing →</Link>
            </nav>
          </div>
        </Emerald>
      </main>
      <Footer />
    </>
  );
}
