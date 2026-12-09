# W10 daily P&L — hand calculation for `day-mixed.json`

Fixture: `packages/core/src/workflows/finance-daily-pnl/fixtures/day-mixed.json`. Amounts in paise.
Settings: shipping ₹60/order (default, so an estimate), RTO return ₹40, packaging ₹15, prepaid fee 2%, COD fee ₹30, margin floor 10% of revenue.

| Order | Revenue ex tax | COGS | CM1 | Shipping | Packaging | Fee | CM2 | Ads | CM3 |
|---|---|---|---|---|---|---|---|---|---|
| A prepaid, SKU-A ×2 @400 + SKU-B ×1 @200, no courier cost | 100000 | 30000 + 6000 | 64000 | 6000 (assumed) | 1500 | 118000 × 2% = 2360 | 54140 | 10000 | 44140 |
| B COD, SKU-A ×1 @200, courier ₹70 | 20000 | 15000 | 5000 | 7000 | 1500 | 3000 | −6500 | 5000 | −11500 |
| C prepaid, POS, SKU-B ×3 @100 − ₹30, RTO, courier ₹90 | 0 (RTO) | 0 | 0 | 9000 | 1500 | 31860 × 2% = 637 | −11137 | 0 | −11137 |
| D cancelled before shipping | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

Order A's order-level amounts are split by line value (80000 : 20000 = 80% / 20%): revenue 80000 / 20000, shipping 4800 / 1200, packaging 1200 / 300, fee 1888 / 472, ads 8000 / 2000.

| Row | Revenue | COGS | CM1 | CM2 | CM3 | CM2 % | Status |
|---|---|---|---|---|---|---|---|
| SKU-A · online store (A + B) | 80000 + 20000 = 100000 | 30000 + 15000 | 55000 | 42112 − 6500 = 35612 | 34112 − 11500 = 22612 | 35.61% | CM1 verified; CM2/CM3 estimated (assumed shipping on A) |
| SKU-B · online store (A; D cancelled) | 20000 | 6000 | 14000 | 12028 | 10028 | 60.14% | estimated (unit cost marked estimate, assumed shipping) |
| SKU-B · POS (C) | 0 | 0 | 0 | −11137 | −11137 | — | below floor: loses money with no revenue |

The rows add back to the order totals: CM2 35612 + 12028 − 11137 = 36503 = 54140 − 6500 − 11137 + 0.
