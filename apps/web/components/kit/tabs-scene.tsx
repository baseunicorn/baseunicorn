/** 11:47 pm: six tabs and the spreadsheet that never adds up. Decorative; the heading carries the meaning. */
const TABS = ["Shopify · Orders", "Shiprocket · NDR", "Razorpay · Settlements", "Zoho Books", "Meta Ads Manager"];

const ROWS: [string, string, string, string, string][] = [
  ["1490 2231 77", "₹1,299", "₹1,299", "₹0", ""],
  ["1490 2231 81", "₹899", "—", "#REF!", "check w/ courier??"],
  ["1490 2232 04", "₹2,150", "₹1,980", "₹170", "why short"],
];

export function TabsScene() {
  const cell = "h-[38px] overflow-hidden whitespace-nowrap border-b border-r border-line px-2.5 py-2 sm:px-3";
  return (
    <div aria-hidden className="border border-ink bg-white shadow-[8px_8px_0_0_#f6f6f4] sm:shadow-[14px_14px_0_0_#f6f6f4]">
      <div className="flex overflow-hidden border-b border-ink bg-paper-2 px-2.5 pt-2.5">
        {TABS.map((t, i) => (
          <div key={t} style={{ zIndex: i }} className={`relative -mr-3.5 min-w-0 flex-[0_1_220px] truncate border border-b-0 border-[#cfcfcc] bg-[#ececea] py-2.5 pl-4 pr-6 text-[13px] text-ink/70 ${i > 1 ? "hidden sm:block" : ""}`}>{t}</div>
        ))}
        <div className="relative z-10 -mb-px min-w-0 flex-[0_1_240px] truncate border border-b-0 border-ink bg-white py-2.5 pb-3 pl-4 pr-6 text-[13px] font-semibold text-ink">COD_remittance_final_v3.xlsx</div>
      </div>
      <div className="grid grid-cols-[32px_repeat(3,minmax(0,1fr))] label text-[13px] text-ink/70 sm:grid-cols-[44px_repeat(5,minmax(0,1fr))]">
        {["", "AWB", "COD due", "Remitted", "Gap", "Note"].map((h, i) => (
          <div key={h || "n"} className={`${cell} bg-paper-2 text-ink/60 ${i > 3 ? "hidden sm:block" : ""}`}>{h}</div>
        ))}
        {ROWS.map((r, ri) => (
          <Row key={r[0]} n={ri + 1} r={r} cell={cell} />
        ))}
        {["4", "…", "…", "…", "…", ""].map((v, i) => (
          <div key={i} className={`${cell} ${i === 0 ? "bg-paper-2 text-ink/60" : "text-ink/25"} ${i > 3 ? "hidden sm:block" : ""}`}>{v}</div>
        ))}
      </div>
    </div>
  );
}

function Row({ n, r, cell }: { n: number; r: [string, string, string, string, string]; cell: string }) {
  return (
    <>
      <div className={`${cell} bg-paper-2 text-ink/60`}>{n}</div>
      {r.map((v, i) => (
        <div key={i} className={`${cell} ${i >= 3 ? "hidden sm:block" : ""} ${v === "#REF!" ? "bg-rose-soft text-rose" : ""}`}>{v}</div>
      ))}
    </>
  );
}
