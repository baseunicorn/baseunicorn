/** Small presentational pieces shared by the cockpit screens. */
import { formatMinor } from "@baseunicorn/core/money";

export const money = (minor: number | null | undefined, currency: string) => (minor == null ? "—" : formatMinor(minor, currency));

export function Tile({ label, value, hint, chip }: { label: string; value: React.ReactNode; hint?: string; chip?: React.ReactNode }) {
  return (
    <div className="border-b border-r border-line bg-white p-5">
      <div className="flex items-start justify-between gap-2">
        <div className="label text-xs uppercase text-ink/45">{label}</div>
        {chip}
      </div>
      <div className="display mt-3 text-[24px] sm:text-[28px] leading-none text-ink">{value}</div>
      {hint && <div className="mt-2 text-xs text-ink/50">{hint}</div>}
    </div>
  );
}

export function Tiles({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-2 border-l border-t border-line lg:grid-cols-4">{children}</div>;
}

export function Section({ title, aside, children }: { title: string; aside?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="mt-12 first:mt-0">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 className="display text-[24px] text-ink">{title}</h2>
        {aside}
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

const STATUS: Record<string, string> = {
  done: "bg-mint-soft text-mint",
  ok: "bg-mint-soft text-mint",
  approved: "bg-mint-soft text-mint",
  connected: "bg-mint-soft text-mint",
  running: "bg-blue text-white",
  todo: "bg-paper-3 text-ink",
  waiting_approval: "bg-amber-soft text-amber",
  pending: "bg-amber-soft text-amber",
  blocked: "bg-rose-soft text-rose",
  failed: "bg-rose-soft text-rose",
  rejected: "bg-rose-soft text-rose",
  error: "bg-rose-soft text-rose",
  cancelled: "bg-paper-3 text-ink/50",
  revoked: "bg-paper-3 text-ink/50",
  expired: "bg-paper-3 text-ink/50",
};
const DATA_STATUS: Record<string, string> = {
  verified: "bg-mint-soft text-mint",
  estimated: "bg-amber-soft text-amber",
  stale: "bg-paper-3 text-ink/70",
  missing: "bg-rose-soft text-rose",
  conflict: "bg-rose-soft text-rose",
};
/** Trust chip for a number (IDEA law 6). `why` lists its inputs; the link goes to where they can be fixed. */
export function DataChip({ status, why, href }: { status: string; why: string; href?: string }) {
  const chip = <span title={why} className={`label inline-block whitespace-nowrap px-1.5 py-0.5 text-[11px] ${DATA_STATUS[status] ?? "bg-paper-3 text-ink"}`}>{status}</span>;
  return href ? <a href={href} aria-label={`${status}: ${why}`}>{chip}</a> : chip;
}

export function Status({ s }: { s: string }) {
  return <span className={`label inline-block whitespace-nowrap px-2 py-0.5 text-xs ${STATUS[s] ?? "bg-paper-3 text-ink"}`}>{s.replace("_", " ")}</span>;
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="border border-dashed border-line p-5 text-sm text-ink/60">{children}</p>;
}

export const ago = (d: Date, now = new Date()) => {
  const s = Math.max(0, Math.round((now.getTime() - d.getTime()) / 1000));
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.round(s / 60)}m ago`;
  if (s < 86400) return `${Math.round(s / 3600)}h ago`;
  return `${Math.round(s / 86400)}d ago`;
};

export const usd = (micro: bigint | number) => `$${(Number(micro) / 1e6).toFixed(Number(micro) < 1e6 ? 3 : 2)}`;

export function Table({ head, children }: { head: string[]; children: React.ReactNode }) {
  return (
    <div className="overflow-x-auto border border-line bg-white">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-line text-left">
            {head.map((h) => (
              <th key={h} className="label whitespace-nowrap px-4 py-3 text-xs font-normal uppercase text-ink/45">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="[&>tr]:border-b [&>tr]:border-line [&>tr:last-child]:border-b-0 [&_td]:px-4 [&_td]:py-3 [&_td]:align-top">{children}</tbody>
      </table>
    </div>
  );
}

/** **bold** inside a line (agents write light markdown). No HTML is ever injected: text stays text. */
function inline(line: string) {
  return line.split(/(\*\*[^*]+\*\*)/g).map((part, i) => (part.startsWith("**") && part.endsWith("**") && part.length > 4 ? <strong key={i}>{part.slice(2, -2)}</strong> : part));
}

/** Agent output: paragraphs, # headings, - / 1. lists and **bold**. */
export function Prose({ text }: { text: string }) {
  const lines = text.replace(/\r/g, "").split("\n");
  return (
    <div className="grid gap-2 break-words text-[15px] leading-[1.65] text-ink">
      {lines.map((raw, i) => {
        const l = raw.trimEnd();
        if (!l.trim()) return null;
        const h = /^(#{1,4})\s+(.*)$/.exec(l);
        if (h) return <p key={i} className="mt-2 font-semibold">{inline(h[2])}</p>;
        const li = /^\s*([-*•]|\d+[.)])\s+(.*)$/.exec(l);
        if (li) return <p key={i} className="flex gap-2 pl-1"><span className="shrink-0 text-ink/45">{/\d/.test(li[1]) ? li[1] : "•"}</span><span>{inline(li[2])}</span></p>;
        return <p key={i}>{inline(l)}</p>;
      })}
    </div>
  );
}
