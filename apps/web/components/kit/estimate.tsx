/**
 * One big number that admits it's an estimate, with the reason underneath (IDEA law 6:
 * never hide an estimate inside a clean number).
 */
export function Estimate({ value, label, reason }: { value: string; label: string; reason: React.ReactNode }) {
  return (
    <div className="text-center">
      <p className="display text-[76px] leading-[0.9] tracking-[-0.06em] sm:text-[168px]">
        {value}
        <sup className="relative top-[0.25em] ml-[0.08em] align-top text-[0.32em] tracking-normal text-amber" title="Estimated">
          <span aria-hidden>≈</span><span className="sr-only">estimated</span>
        </sup>
      </p>
      <p className="mt-5 text-lg text-ink/70">{label}</p>
      <p className="mx-auto mt-9 inline-block max-w-[560px] bg-amber-soft px-5 py-3.5 text-left text-base text-[#5c3b00]">
        <b className="label font-semibold">Estimated.</b> {reason}
      </p>
    </div>
  );
}
