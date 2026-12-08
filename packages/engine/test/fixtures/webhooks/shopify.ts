/** Shopify webhook deliveries as they arrive (headers + body), trimmed from Shopify's sample payloads. */
export const SHOP = "inbox-test.myshopify.com";
const order = (id: number, updated: string, extra: Record<string, unknown> = {}) => JSON.stringify({ id, admin_graphql_api_id: `gid://shopify/Order/${id}`, name: `#${id}`, updated_at: updated, financial_status: "paid", ...extra });

export const deliveries = {
  ordersCreate: { deliveryId: "b54557e4-bdd9-4b37-8a5f-bf7d70bcd043", topic: "orders/create", triggeredAt: new Date("2026-12-09T04:30:00Z"), rawBody: order(1001, "2026-12-09T10:00:00+05:30") },
  ordersUpdated: { deliveryId: "0f1e6c39-3e0b-4f0b-9b2e-7d3c1b9e2a11", topic: "orders/updated", triggeredAt: new Date("2026-12-09T04:35:00Z"), rawBody: order(1001, "2026-12-09T10:05:00+05:30", { financial_status: "refunded" }) },
  appUninstalled: { deliveryId: "6a2c1b88-2f8e-4d1a-9a55-0c3d1e7f9b20", topic: "app/uninstalled", triggeredAt: new Date("2026-12-09T05:00:00Z"), rawBody: JSON.stringify({ id: 1, domain: SHOP }) },
  customersRedact: { deliveryId: "c0ffee00-1111-4222-8333-944455556666", topic: "customers/redact", triggeredAt: new Date("2026-12-09T05:10:00Z"), rawBody: JSON.stringify({ shop_id: 1, shop_domain: SHOP, customer: { id: 207119551, email: "john@example.com", phone: "555-625-1199" }, orders_to_redact: [299938, 280263] }) },
};
