import Link from "next/link";
import { decide } from "@/app/app/brand/[id]/actions";
import { ago, money } from "./ui";

export type ApprovalView = {
  id: string;
  brandId: string;
  tool: string;
  summary: string;
  input: unknown;
  amountMinor: number | null;
  createdAt: Date;
  agent: string | null;
  taskId: string;
  taskTitle: string;
  why: string;
};

type Block = { type: string; text?: string; id?: string };

/** The agent's own words in the turn where it made this call: its reason, shown as "why". */
export function whyFromRun(messages: unknown, toolUseId: string) {
  const list = Array.isArray(messages) ? (messages as { role: string; content: Block[] | string }[]) : [];
  const turn = list.find((m) => m.role === "assistant" && Array.isArray(m.content) && m.content.some((b) => b.type === "tool_use" && b.id === toolUseId));
  const text = Array.isArray(turn?.content) ? turn.content.filter((b) => b.type === "text").map((b) => b.text).join("\n").trim() : "";
  return text;
}

/** What, why, the exact payload and amount; approve or reject with a note. Questions get an answer box instead. */
export function ApprovalCard({ a, currency, canDecide, back = "" }: { a: ApprovalView; currency: string; canDecide: boolean; back?: string }) {
  const question = a.tool === "ask_founder";
  const q = question ? String((a.input as { question?: string })?.question ?? a.summary) : null;
  return (
    <article className="border border-line bg-white">
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-line p-5">
        <div className="min-w-0">
          <p className="label text-xs uppercase text-ink/45">
            {question ? "Question" : "Approve"} · {a.agent ?? "agent"} · {ago(a.createdAt)}
          </p>
          <h3 className="mt-2 text-[17px] font-semibold text-ink">{q ?? a.summary}</h3>
          <Link href={`/app/brand/${a.brandId}/tasks/${a.taskId}`} className="mt-1 inline-block text-sm text-ink/60 underline-offset-2 hover:underline">
            Task: {a.taskTitle}
          </Link>
        </div>
        {a.amountMinor != null && <div className="display text-[26px] leading-none text-ink">{money(a.amountMinor, currency)}</div>}
      </header>
      {a.why && (
        <div className="border-b border-line p-5">
          <p className="label text-xs uppercase text-ink/45">Why</p>
          <p className="mt-2 whitespace-pre-wrap text-sm text-ink/80">{a.why}</p>
        </div>
      )}
      {!question && (
        <details className="border-b border-line p-5">
          <summary className="label cursor-pointer text-xs uppercase text-ink/45">Exact payload · {a.tool}</summary>
          <pre className="mt-3 overflow-x-auto bg-paper-2 p-3 text-xs text-ink">{JSON.stringify(a.input, null, 2)}</pre>
        </details>
      )}
      {canDecide ? (
        <form action={decide} className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center">
          <input type="hidden" name="brandId" value={a.brandId} />
          <input type="hidden" name="approvalId" value={a.id} />
          <input type="hidden" name="back" value={back} />
          {question ? (
            <>
              <input name="note" required className="field flex-1" placeholder="Your answer" aria-label="Your answer" />
              <button name="decision" value="approved" className="btn btn-ink btn-sm">Answer</button>
            </>
          ) : (
            <>
              <input name="note" className="field flex-1" placeholder="Note for the agent (optional)" aria-label="Note" />
              <div className="flex gap-2">
                <button name="decision" value="approved" className="btn btn-blue btn-sm">Approve</button>
                <button name="decision" value="rejected" className="btn btn-ghost btn-sm">Reject</button>
              </div>
            </>
          )}
        </form>
      ) : (
        <p className="p-5 text-sm text-ink/60">Waiting for the brand&apos;s owner or an admin.</p>
      )}
    </article>
  );
}
