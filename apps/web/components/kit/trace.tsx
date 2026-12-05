import type { TraceRow } from "@/lib/availability";

const KIND: Record<TraceRow["kind"], string> = { checks: "Checks", drafts: "Drafts", approve: "You", acts: "Acts", you: "You" };

/** A workflow, step by step, from its catalogue definition. "You approve" rows are emphasised. */
export function Trace({ rows }: { rows: TraceRow[] }) {
  return (
    <ol className="border-l border-ink/20">
      {rows.map((r, i) => {
        const strong = r.kind === "approve" || r.kind === "you";
        return (
          <li key={i} className="relative grid grid-cols-[72px_minmax(0,1fr)] gap-3 py-2 pl-5">
            <span aria-hidden className={`absolute -left-[4.5px] top-[15px] size-2 ${strong ? "bg-blue" : "border border-ink/40 bg-white"}`} />
            <span className={`label text-[13px] ${strong ? "text-blue" : "text-ink/60"}`}>{KIND[r.kind]}</span>
            <span className={`text-[15px] leading-snug ${strong ? "font-semibold text-ink" : "text-ink/80"}`}>
              {r.kind === "approve" ? "approve" : r.text}
              {r.where && r.kind === "acts" && !r.text.includes(r.where) && <span className="text-ink/60"> · {r.where}</span>}
              {r.verified && <span className="mt-0.5 block label text-[12.5px] text-blue">✓ Checked in the tool afterwards</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
