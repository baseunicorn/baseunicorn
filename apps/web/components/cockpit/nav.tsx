"use client";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

const TABS = [
  ["", "Today"],
  ["/workflows", "Workflows"],
  ["/tasks", "Tasks"],
  ["/team", "Team"],
  ["/runs", "Runs"],
  ["/data", "Data"],
  ["/costs", "Costs"],
  ["/connections", "Connections"],
  ["/settings", "Settings"],
] as const;

export function CockpitTabs({ brandId, badge }: { brandId: string; badge: number }) {
  const path = usePathname();
  const base = `/app/brand/${brandId}`;
  return (
    <nav className="-mb-px flex gap-1 overflow-x-auto">
      {TABS.map(([href, label]) => {
        const to = base + href;
        const active = href === "" ? path === base : path.startsWith(to);
        return (
          <Link key={href} href={to} className={`label whitespace-nowrap border-b-2 px-3 py-3 text-sm ${active ? "border-white text-white" : "border-transparent text-white/60 hover:text-white"}`}>
            {label}
            {href === "" && badge > 0 && <span className="ml-2 inline-block min-w-5 bg-gold px-1.5 text-center text-xs text-ink">{badge}</span>}
          </Link>
        );
      })}
    </nav>
  );
}

/** Shows ?msg=… from a server action (errors and confirmations). */
export function Flash() {
  const msg = useSearchParams().get("msg");
  if (!msg) return null;
  return <p role="status" className="mb-6 border border-line bg-paper-2 px-4 py-3 text-sm text-ink">{msg}</p>;
}
