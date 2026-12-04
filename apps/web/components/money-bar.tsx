/**
 * "Where the money goes": one shelf price split into who gets what, left to right, ending in what
 * the brand keeps. Built from a costing ChannelRow, so the parts always add back up to the MRP:
 * MRP − discount − tax − fees − delivery − making − ads = what you keep (CM2).
 */
export type MoneyRow = {
  key: string;
  channel: string;
  sellingPrice: number;
  netRevenue: number;
  channelFees: number;
  fulfilment: number;
  landed: number;
  marketing: number;
  cm2: number;
};

const FEES: Record<string, string> = {
  d2c: "Payment gateway",
  marketplace: "Marketplace fees",
  quick: "App's cut",
  retail: "Shop + distributor",
};

export function moneyParts(mrp: number, r: MoneyRow, taxName = "Tax") {
  return [
    { k: "discount", label: "Discount", what: "Average price cut shoppers see on this channel", v: mrp - r.sellingPrice, c: "#d9d9d9" },
    { k: "tax", label: taxName, what: "Goes to the government", v: r.sellingPrice - r.netRevenue, c: "#a3a3a3" },
    { k: "fees", label: FEES[r.key] ?? "Channel fees", what: "What the store, app or middlemen charge", v: r.channelFees, c: "#ecc880" },
    { k: "delivery", label: "Delivery & returns", what: "Shipping, returned orders and damage", v: r.fulfilment, c: "#ff8a4c" },
    { k: "making", label: "Making it", what: "Product, pack and freight to your warehouse", v: r.landed, c: "#262626" },
    { k: "ads", label: "Ads", what: "Spend to win each sale", v: r.marketing, c: "#6b6b6b" },
    { k: "keep", label: "You keep", what: "Left for rent, salaries and profit", v: r.cm2, c: "#00774b" },
  ];
}

export function MoneyBar({ mrp, row, fmt, taxName, legend = true }: { mrp: number; row: MoneyRow; fmt: (n: number) => string; taxName?: string; legend?: boolean }) {
  const parts = moneyParts(mrp, row, taxName);
  const total = parts.reduce((a, p) => a + Math.max(0, p.v), 0) || 1;
  const loss = row.cm2 < 0;
  return (
    <div>
      <div className="flex h-11 w-full overflow-hidden border border-ink" role="img" aria-label={`Of ${fmt(mrp)}: ${parts.map((p) => `${p.label} ${fmt(Math.max(0, p.v))}`).join(", ")}`}>
        {parts.map((p) =>
          p.v > 0 ? (
            <div
              key={p.k}
              title={`${p.label}: ${fmt(p.v)}`}
              className="relative flex h-full items-center justify-center overflow-hidden border-r border-white/70 last:border-r-0 transition-[width] duration-500 ease-out"
              style={{ width: `${(p.v / total) * 100}%`, background: p.c }}
            >
              {p.k === "keep" && p.v / total > 0.12 && <span className="label text-[11px] text-white">{fmt(p.v)}</span>}
            </div>
          ) : null,
        )}
      </div>
      {legend && (
        <ul className="mt-4 grid gap-x-6 gap-y-2.5 sm:grid-cols-2">
          {parts.map((p) => {
            const keep = p.k === "keep";
            return (
              <li key={p.k} className={`flex items-start gap-2.5 text-sm ${keep ? "sm:col-span-2 border-t border-line pt-3" : ""}`}>
                <span aria-hidden className="mt-1 h-3 w-3 shrink-0 border border-ink/20" style={{ background: p.c }} />
                <span className="min-w-0 flex-1">
                  <span className={`flex justify-between gap-3 ${keep ? "font-semibold text-ink" : "text-ink"}`}>
                    <span>{p.label}</span>
                    <span className={`label ${keep && loss ? "text-rose" : ""}`}>{keep && loss ? `−${fmt(-p.v)}` : fmt(Math.max(0, p.v))}</span>
                  </span>
                  <span className="block text-xs text-ink/60">{keep && loss ? "You lose money on every sale here" : p.what}</span>
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
