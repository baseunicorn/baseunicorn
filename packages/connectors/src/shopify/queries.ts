/**
 * Admin GraphQL queries. Page sizes keep each query's requested cost under Shopify's 1,000-point limit.
 * No customer names, emails or phone numbers are requested (ARCHITECTURE §13): city/region/postcode only.
 */
const money = "shopMoney { amount currencyCode }";

export const SHOP_QUERY = `query Shop { shop { name myshopifyDomain currencyCode ianaTimezone billingAddress { countryCodeV2 } } }`;

export const VARIANTS_QUERY = `query Variants($cursor: String, $query: String) {
  productVariants(first: 100, after: $cursor, query: $query) {
    pageInfo { hasNextPage endCursor }
    nodes {
      id sku title price updatedAt
      product { id title handle status vendor productType }
      inventoryItem { id tracked unitCost { amount } }
    }
  }
}`;

export const INVENTORY_QUERY = `query Inventory($cursor: String) {
  inventoryItems(first: 25, after: $cursor) {
    pageInfo { hasNextPage endCursor }
    nodes {
      id tracked
      variant { id }
      inventoryLevels(first: 10) { nodes { id updatedAt location { id name } quantities(names: ["available"]) { name quantity } } }
    }
  }
}`;

export const CUSTOMERS_QUERY = `query Customers($cursor: String, $query: String) {
  customers(first: 100, after: $cursor, query: $query, sortKey: UPDATED_AT) {
    pageInfo { hasNextPage endCursor }
    nodes { id createdAt updatedAt numberOfOrders amountSpent { amount } defaultAddress { city provinceCode countryCodeV2 zip } }
  }
}`;

export const ORDER_LINE_PAGE = 15;
export const ORDERS_QUERY = `query Orders($cursor: String, $query: String) {
  orders(first: 5, after: $cursor, query: $query, sortKey: UPDATED_AT) {
    pageInfo { hasNextPage endCursor }
    nodes {
      id name createdAt updatedAt closedAt cancelledAt cancelReason
      displayFinancialStatus displayFulfillmentStatus paymentGatewayNames sourceName tags currencyCode
      totalPriceSet { ${money} } subtotalPriceSet { ${money} } totalDiscountsSet { ${money} }
      totalShippingPriceSet { ${money} } totalTaxSet { ${money} } totalRefundedSet { ${money} }
      customer { id }
      shippingAddress { city provinceCode countryCodeV2 zip }
      lineItems(first: ${ORDER_LINE_PAGE}) {
        pageInfo { hasNextPage }
        nodes { id sku name quantity variant { id } originalUnitPriceSet { ${money} } totalDiscountSet { ${money} } }
      }
      fulfillments(first: 5) { id status displayStatus createdAt deliveredAt inTransitAt trackingInfo(first: 1) { company number } }
      refunds(first: 5) { id createdAt note totalRefundedSet { ${money} } refundLineItems(first: 10) { nodes { quantity restockType } } }
    }
  }
}`;

export const UPDATE_PRICE_MUTATION = `mutation UpdatePrice($productId: ID!, $variants: [ProductVariantsBulkInput!]!) {
  productVariantsBulkUpdate(productId: $productId, variants: $variants) {
    productVariants { id price }
    userErrors { field message }
  }
}`;

export const CREATE_DISCOUNT_MUTATION = `mutation CreateDiscount($discount: DiscountCodeBasicInput!) {
  discountCodeBasicCreate(basicCodeDiscount: $discount) {
    codeDiscountNode { id }
    userErrors { field message }
  }
}`;

/** Read-backs after a write (CLAUDE.md rule 12): the change counts as done only when Shopify shows it. */
export const VARIANT_PRICE_QUERY = `query VariantPrice($id: ID!) {
  productVariant(id: $id) { id price compareAtPrice }
}`;

export const DISCOUNT_QUERY = `query DiscountNode($id: ID!) {
  codeDiscountNode(id: $id) {
    id
    codeDiscount { ... on DiscountCodeBasic { status codes(first: 5) { nodes { code } } } }
  }
}`;

export const WEBHOOK_CREATE_MUTATION = `mutation Hook($topic: WebhookSubscriptionTopic!, $url: String!) {
  webhookSubscriptionCreate(topic: $topic, webhookSubscription: { uri: $url, format: JSON }) {
    webhookSubscription { id }
    userErrors { field message }
  }
}`;
