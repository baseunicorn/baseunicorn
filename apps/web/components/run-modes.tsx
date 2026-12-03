import { RUN_MODES } from "@/lib/run-modes";
import { Nubs } from "./highlight";
import { StatusTag } from "./status";
import { WaitlistForm } from "./waitlist";

/**
 * Three ways to run it (ARCHITECTURE §10.1). `detail` adds the facts table and the desktop
 * early-access form (used on /oss); the compact version links out instead.
 */
export function RunModes({ detail = false }: { detail?: boolean }) {
  return (
    <ul className="grid gap-4 lg:grid-cols-3">
      {RUN_MODES.map((m) => (
        <li key={m.id} id={m.id === "desktop" ? "desktop" : undefined} className="hatch-card scroll-mt-6">
          <div className="hatch-face relative flex h-full flex-col border border-line bg-white p-5">
            <Nubs />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="label text-sm text-blue">{m.id === "cloud" ? "01" : m.id === "desktop" ? "02" : "03"}</p>
              <StatusTag s={m.status} />
            </div>
            <h3 className="mt-4 display text-[24px] leading-[1.15] tracking-[-0.03em] text-ink">{m.name}</h3>
            <p className="mt-3 text-sm leading-[1.5] text-ink/60">{m.who}</p>
            <p className="mt-4 label text-xs text-ink">{m.price}</p>
            {detail && (
              <dl className="mt-5 border border-line">
                {m.facts.map(([k, v]) => (
                  <div key={k} className="grid grid-cols-[96px_1fr] border-b border-line last:border-b-0">
                    <dt className="border-r border-line bg-paper-2 px-3 py-2.5 label text-xs text-ink/60">{k}</dt>
                    <dd className="px-3 py-2.5 text-sm text-ink/80">{v}</dd>
                  </div>
                ))}
              </dl>
            )}
            <p className="mt-5 flex-1 text-xs leading-[1.5] text-ink/60">{m.statusNote}</p>
            {detail && m.id === "desktop" && (
              <div className="mt-4">
                <WaitlistForm plan="updates" currency="INR" autoFocus={false} cta="Notify me" done="Thanks. We'll email you when the first build is out." source="oss-desktop" />
              </div>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
