import { RUN_MODES } from "@/lib/run-modes";
import { StatusTag } from "./status";

/** Two ways to run it: Cloud or self-host. `detail` adds the facts table (used on /oss). */
export function RunModes({ detail = false }: { detail?: boolean }) {
  return (
    <ul className="grid gap-4 md:grid-cols-2">
      {RUN_MODES.map((m) => (
        <li key={m.id} id={m.id} className="ui-card flex scroll-mt-24 flex-col p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="kicker text-brand">{m.id === "cloud" ? "01" : "02"}</p>
            <StatusTag s={m.status} />
          </div>
          <h3 className="display mt-4 text-[24px] text-fg sm:text-[28px]">{m.name}</h3>
          <p className="mt-3 text-[15px] leading-relaxed text-fg-2">{m.who}</p>
          <p className="mt-4 text-[14px] font-semibold text-fg">{m.price}</p>
          {detail && (
            <dl className="mt-6 divide-y divide-hair border-y border-hair">
              {m.facts.map(([k, v]) => (
                <div key={k} className="grid grid-cols-[96px_1fr] gap-3 py-3">
                  <dt className="text-[13px] text-fg-2">{k}</dt>
                  <dd className="text-sm text-fg">{v}</dd>
                </div>
              ))}
            </dl>
          )}
          <p className="mt-5 flex-1 text-xs leading-relaxed text-fg-2">{m.statusNote}</p>
        </li>
      ))}
    </ul>
  );
}
