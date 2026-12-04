/**
 * pnpm seed:demo [--email you@example.com]
 * Creates (or replaces) the demo brand "Vitalo (demo)" with 90 days of operating data in DATABASE_URL.
 * With --email, that user becomes the demo workspace's owner so the brand shows up in the app.
 */
import { seedDemo } from "../src/demo";
import { formatMinor } from "@baseunicorn/core/money";
import { dayRange, localDay, pnl } from "@baseunicorn/core/ops";

const i = process.argv.indexOf("--email");
const email = i > 0 ? process.argv[i + 1] : undefined;
if (!process.env.DATABASE_URL) throw new Error("Set DATABASE_URL (a development database, never production)");

const t0 = Date.now();
const r = await seedDemo({ ownerEmail: email });
const last30 = dayRange(localDay(new Date(Date.now() - 86_400_000), "Asia/Kolkata"), 30, "Asia/Kolkata");
const p = await pnl(r.brandId, last30.from, last30.to);
const f = (m: number) => formatMinor(m, "INR");
console.log(`Demo brand ${r.brandId}: ${r.orders} orders, ${r.customers} customers, ${r.payouts} payouts, ${r.adDays} ad-days, ${r.reviews} reviews, ${r.tickets} tickets (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
console.log(`Last 30 days: ${p.orders} orders · net revenue ${f(p.netRevenueMinor)} · CM1 ${f(p.cm1Minor)} · CM2 ${f(p.cm2Minor)} · ads ${f(p.adSpendMinor)} · CM3 ${f(p.cm3Minor)} · RTO ${p.rtoPct}% · COD ${p.codSharePct}%`);
console.log(`Events raised: ${r.events.join(", ") || "none"}${r.agents ? ` · agents hired: ${r.agents.length}` : ""}`);
process.exit(0);
