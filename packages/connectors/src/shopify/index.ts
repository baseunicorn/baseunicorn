import { defineConnector } from "../contract";
import { createDiscount, updatePrice, verifyDiscount, verifyPrice } from "./actions";
import { SHOPIFY_SCOPES } from "./oauth";
import { syncShopify } from "./sync";
import { SHOPIFY_WEBHOOK_TOPICS } from "./webhooks";

export const shopify = defineConnector({
  key: "shopify",
  auth: "oauth",
  scopes: SHOPIFY_SCOPES,
  sync: { full: (ctx) => syncShopify(ctx, null), incremental: (ctx, since) => syncShopify(ctx, since) },
  webhookTopics: SHOPIFY_WEBHOOK_TOPICS,
  actions: { update_price: updatePrice, create_discount: createDiscount },
  verify: { update_price: (ctx, i, r) => verifyPrice(ctx, i, r), create_discount: (ctx, i, r) => verifyDiscount(ctx, i, r) },
});

export * from "./client";
export * from "./normalise";
export * from "./oauth";
export * from "./webhooks";
export { syncShopify, writeOrder } from "./sync";
export { SHOP_QUERY } from "./queries";
