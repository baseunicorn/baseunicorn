import type { TraceRow } from "@/lib/availability";

const KIND: Record<TraceRow["kind"], string> = { checks: "Checks", drafts: "Drafts", approve: "You", acts: "Acts", you: "You" };

/** A workflow, step by step, from its catalogue definition. "You approve" rows are emphasised. */
export function Trace({ rows }: { rows: TraceRow[] }) {
  return (
    <ol className="border-l border-hair">
      {rows.map((r, i) => {
        const strong = r.kind === "approve" || r.kind === "you";
        return (
          <li key={i} className="relative grid grid-cols-[72px_minmax(0,1fr)] gap-3 py-2 pl-5">
            <span aria-hidden className={`absolute -left-[4.5px] top-[15px] size-2 rounded-full ${strong ? "bg-brand" : "border border-fg/30 bg-white"}`} />
            <span className={`text-[13px] font-medium ${strong ? "text-brand" : "text-fg-2"}`}>{KIND[r.kind]}</span>
            <span className={`text-[15px] leading-snug ${strong ? "font-semibold text-fg" : "text-fg"}`}>
              {r.kind === "approve" ? "approve" : r.text}
              {r.where && r.kind === "acts" && !r.text.includes(r.where) && <span className="text-fg-2"> · {r.where}</span>}
              {r.verified && <span className="mt-0.5 block text-[13px] font-medium text-brand">✓ Checked in the tool afterwards</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
