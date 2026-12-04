"use client";
import { useEffect, useRef, useState } from "react";
import { BrandIcon } from "../brand-logo";
import { LogoMark } from "../logo";
import { useReducedMotion } from "../motion/reveal";
import { track } from "../analytics";
import type { BrandSlug } from "@/lib/brand-icons";

/**
 * "The Between": your tools around BaseUnicorn, with work moving along the threads. A demo brand with
 * sample events (labelled). The approval card is real UI: approve and watch it reach Shiprocket and come
 * back verified. Nothing is sent anywhere.
 */
type Node = { id: string; name: string; x: number; y: number; slug?: BrandSlug; mono?: string };
const C = { x: 300, y: 270 };
const NODES: Node[] = [
  { id: "shopify", name: "Shopify", x: 300, y: 64, slug: "shopify" },
  { id: "shiprocket", name: "Shiprocket", x: 506, y: 206, mono: "SR" },
  { id: "razorpay", name: "Razorpay", x: 424, y: 450, slug: "razorpay" },
  { id: "zoho", name: "Zoho Books", x: 176, y: 450, mono: "ZB" },
  { id: "meta", name: "Meta Ads", x: 94, y: 206, slug: "meta" },
];

const EVENTS: { node: string; title: string; detail: string }[] = [
  { node: "shiprocket", title: "A delivery failed", detail: "the customer wasn't home" },
  { node: "shopify", title: "New cash-on-delivery order", detail: "looks risky, confirmation drafted" },
  { node: "razorpay", title: "Razorpay paid out ₹1,84,220", detail: "matched to 212 orders" },
  { node: "meta", title: "₹3,200 spent on ads", detail: "for a product that's out of stock" },
  { node: "zoho", title: "Stock running low", detail: "reorder drafted for you" },
];

function path(n: Node) {
  const mx = (n.x + C.x) / 2, my = (n.y + C.y) / 2;
  const dx = C.x - n.x, dy = C.y - n.y, len = Math.hypot(dx, dy);
  const k = 34 / len;
  return `M ${n.x} ${n.y} Q ${mx - dy * k} ${my + dx * k} ${C.x} ${C.y}`;
}

type Phase = "idle" | "sending" | "verified" | "skipped";

export function HeroGraph() {
  const reduce = useReducedMotion();
  const [i, setI] = useState(0);
  const [phase, setPhase] = useState<Phase>("idle");
  const send = useRef<SVGAnimateMotionElement>(null);

  useEffect(() => {
    if (reduce) return;
    const t = setInterval(() => setI((x) => (x + 1) % EVENTS.length), 2600);
    return () => clearInterval(t);
  }, [reduce]);

  const approve = () => {
    track("approval_decided", { demo: true, item: "hero-ndr", decision: "approved" });
    if (reduce) return setPhase("verified");
    setPhase("sending");
    requestAnimationFrame(() => send.current?.beginElement());
    setTimeout(() => setPhase("verified"), 1500);
  };

  const ev = EVENTS[i];
  const active = phase === "sending" ? "shiprocket" : ev.node;

  return (
    <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-12">
     <div className="mx-auto w-full max-w-[600px]">
      <svg viewBox="0 0 600 520" className="w-full" role="img" aria-label="Your tools connected to BaseUnicorn, with work moving between them">
        <defs>
          <radialGradient id="core-glow">
            <stop offset="0%" stopColor="#3ddc97" stopOpacity=".45" />
            <stop offset="100%" stopColor="#3ddc97" stopOpacity="0" />
          </radialGradient>
          {NODES.map((n) => <path key={n.id} id={`thread-${n.id}`} d={path(n)} />)}
        </defs>

        <circle cx={C.x} cy={C.y} r="150" fill="url(#core-glow)" />
        <circle cx={C.x} cy={C.y} r="118" fill="none" stroke="#3ddc97" strokeOpacity=".14" strokeDasharray="2 6" />

        {NODES.map((n) => (
          <use key={n.id} href={`#thread-${n.id}`} fill="none" stroke={active === n.id ? "#3ddc97" : "#ffffff"} strokeOpacity={active === n.id ? 0.9 : 0.18} strokeWidth={active === n.id ? 1.6 : 1} style={{ transition: "stroke .4s, stroke-opacity .4s" }} />
        ))}

        {!reduce &&
          NODES.map((n, k) => (
            <g key={n.id}>
              <rect x="-3" y="-3" width="6" height="6" fill="#3ddc97">
                <animateMotion dur={`${3 + k * 0.45}s`} repeatCount="indefinite" begin={`${k * 0.6}s`} rotate="auto"><mpath href={`#thread-${n.id}`} /></animateMotion>
              </rect>
              <rect x="-2.5" y="-2.5" width="5" height="5" fill="#ffffff" opacity=".8">
                <animateMotion dur={`${4.2 + k * 0.3}s`} repeatCount="indefinite" begin={`${1.2 + k * 0.5}s`} keyPoints="1;0" keyTimes="0;1" calcMode="linear"><mpath href={`#thread-${n.id}`} /></animateMotion>
              </rect>
            </g>
          ))}

        {/* the approved action travelling out to Shiprocket */}
        {!reduce && (
          <rect x="-6" y="-6" width="12" height="12" fill="#ffffff" opacity={phase === "sending" ? 1 : 0}>
            <animateMotion ref={send} dur="1.2s" begin="indefinite" fill="freeze" keyPoints="1;0" keyTimes="0;1" calcMode="spline" keySplines=".4 0 .2 1"><mpath href="#thread-shiprocket" /></animateMotion>
          </rect>
        )}

        {/* core */}
        <g>
          <rect x={C.x - 42} y={C.y - 42} width="84" height="84" rx="22" fill="#03100a" stroke="#3ddc97" strokeOpacity=".7" />
          <foreignObject x={C.x - 22} y={C.y - 24} width="44" height="44">
            <div className="flex h-full w-full items-center justify-center text-white"><LogoMark className="h-9 w-9" /></div>
          </foreignObject>
        </g>

        {NODES.map((n) => {
          const on = active === n.id;
          return (
            <g key={n.id} transform={`translate(${n.x} ${n.y})`}>
              {on && !reduce && <rect key={`${i}-${phase}`} x="-30" y="-30" width="60" height="60" rx="16" fill="none" stroke="#3ddc97" className="ping-ring" />}
              <rect x="-28" y="-28" width="56" height="56" rx="15" fill={on ? "#ffffff" : "#071c13"} stroke={on ? "#ffffff" : "rgba(255,255,255,.28)"} style={{ transition: "fill .3s" }} />
              {n.slug ? (
                <foreignObject x="-12" y="-12" width="24" height="24">
                  <div className={`flex h-full w-full items-center justify-center ${on ? "text-ink" : "text-white"}`}><BrandIcon slug={n.slug} className="h-6 w-6" /></div>
                </foreignObject>
              ) : (
                <text textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize="15" letterSpacing="-0.5" fill={on ? "#010101" : "#ffffff"}>{n.mono}</text>
              )}
              <text y="48" textAnchor="middle" fontSize="13" fill="#ffffff" fillOpacity={on ? 1 : 0.75} className="font-mono">{n.name}</text>
            </g>
          );
        })}
      </svg>

      {/* live event under the graph */}
      <p aria-live="polite" className="mx-auto -mt-1 flex min-h-[44px] max-w-[460px] items-center justify-center gap-3 text-center label text-[13px] text-white/90">
        <span aria-hidden className="size-1.5 shrink-0 bg-signal" />
        <span><b className="font-semibold text-white">{ev.title}</b> · {ev.detail}</span>
      </p>

     </div>

      {/* the approval you can press */}
      <div className="relative z-10 mx-auto w-full max-w-[420px] rounded-2xl bg-white p-5 text-ink shadow-[0_30px_80px_-20px_rgba(61,220,151,.45)]">
        {phase === "idle" && (
          <>
            <p className="flex items-center gap-2 label text-xs text-[#5c3b00]"><span aria-hidden className="size-1.5 bg-amber" />Awaiting your approval</p>
            <p className="mt-2 text-[17px] font-bold leading-snug">Re-attempt 7 failed deliveries</p>
            <p className="mt-1 text-sm text-ink/70">The customer wasn&apos;t home. Try again tomorrow?</p>
            <div className="mt-4 flex items-center gap-4">
              <button type="button" onClick={approve} className="btn h-10 bg-blue px-6 text-white hover:bg-blue-deep">Approve</button>
              <button type="button" onClick={() => setPhase("skipped")} className="text-sm font-medium text-ink/70 underline underline-offset-4 hover:text-ink">Not now</button>
            </div>
          </>
        )}
        {phase === "sending" && (
          <div aria-live="polite">
            <p className="label text-xs text-ink/70">Approved</p>
            <p className="mt-2 text-[17px] font-bold">Asking Shiprocket to try again…</p>
          </div>
        )}
        {(phase === "verified" || phase === "skipped") && (
          <div aria-live="polite">
            <p className={`label text-xs ${phase === "verified" ? "text-blue" : "text-ink/70"}`}>{phase === "verified" ? "Done, and checked" : "Skipped"}</p>
            <p className="mt-2 text-[17px] font-bold">{phase === "verified" ? "Shiprocket confirmed it ✓" : "Nothing was changed."}</p>
            <p className="mt-1 text-sm text-ink/70">{phase === "verified" ? "7 parcels go out again tomorrow." : "It stays in your inbox for later."}</p>
            <button type="button" onClick={() => setPhase("idle")} className="mt-3 text-sm font-semibold underline underline-offset-4">Replay</button>
          </div>
        )}
        <p className="mt-4 border-t border-line pt-3 label text-[11px] text-ink/60">Demo brand. Sample events. Try it.</p>
      </div>
    </div>
  );
}
