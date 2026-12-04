/**
 * Event types agents can be triggered by (ARCHITECTURE §6.4). Packs may add more in PACK.md `events:`.
 * content:check rejects a trigger whose `on:` is not in this list or a loaded pack's list.
 */
export const CORE_EVENTS = {
  /** Derived after each sync (core/ops, Phase 4). */
  "inventory.low_cover": "A variant's days of stock cover fell below its threshold (payload: variant, sku, days_cover, available)",
  "ads.spend_spike": "Daily ad spend on a campaign is well above its trailing average (payload: platform, campaign, spend_minor, avg_minor)",
  "ads.roas_drop": "ROAS on a campaign fell well below its trailing average (payload: platform, campaign, roas, avg_roas)",
  "orders.rto_spike": "Return-to-origin rate is above its trailing average (payload: rto_pct, avg_pct, courier?, pincode?)",
  "reviews.negative": "A new review at or below 2 stars (payload: source, rating, product?)",
  "payout.mismatch": "A payout does not match the orders it settles (payload: provider, payout_id, gap_minor)",
  /** Raised by connectors (webhooks or sync diffs). */
  "order.ndr_raised": "A courier raised a non-delivery report on a shipment (payload: order, awb, courier, ndr_reason)",
  "ticket.created": "A new support ticket or customer message (payload: ticket, channel, subject, order?)",
} as const;

export type CoreEvent = keyof typeof CORE_EVENTS;
export const CORE_EVENT_TYPES = Object.keys(CORE_EVENTS) as CoreEvent[];
