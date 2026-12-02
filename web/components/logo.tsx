export function LogoMark({ className = "h-7 w-7" }: { className?: string }) {
  // A wax-seal "M": the founder's approval mark.
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <circle cx="16" cy="16" r="15" fill="#ff5b14" />
      <circle cx="16" cy="16" r="11.5" fill="none" stroke="#0e0d0b" strokeWidth="1.2" strokeDasharray="1.6 1.6" />
      <path d="M9.5 21.5V11l6.5 7 6.5-7v10.5" fill="none" stroke="#0e0d0b" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Logo({ dark = false }: { dark?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-2 ${dark ? "text-paper" : "text-ink"}`}>
      <LogoMark />
      <span className="text-[1.15rem] font-semibold tracking-tight">
        Mogul<span className="font-mono text-[0.9rem] font-medium ml-1 px-1.5 py-0.5 rounded-md bg-saffron text-ink align-[2px]">OS</span>
      </span>
    </span>
  );
}
