/** How every job runs, as one line with a pulse travelling through it. Static under reduced motion. */
const STEPS: { k: string; t: string; you?: boolean }[] = [
  { k: "01", t: "Reads your tools" },
  { k: "02", t: "Drafts the fix" },
  { k: "03", t: "You approve", you: true },
  { k: "04", t: "Acts in the tool" },
  { k: "05", t: "Checks it worked" },
];

export function Pipeline() {
  return (
    <div className="relative">
      <div aria-hidden className="absolute inset-x-0 top-[27px] hidden h-px overflow-hidden bg-white/20 md:block">
        <span className="pulse-run absolute top-0 h-px w-24 bg-gradient-to-r from-transparent via-signal to-transparent" />
      </div>
      <ol className="relative grid gap-6 md:grid-cols-5 md:gap-4">
        {STEPS.map((s) => (
          <li key={s.k} className="flex items-center gap-4 md:flex-col md:items-start">
            <span className={`grid size-[54px] shrink-0 place-items-center rounded-full border label text-sm ${s.you ? "border-signal bg-signal text-night" : "border-white/30 bg-night text-white"}`}>{s.k}</span>
            <span className={`text-lg leading-tight ${s.you ? "font-bold text-signal" : "text-white"}`}>{s.t}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
