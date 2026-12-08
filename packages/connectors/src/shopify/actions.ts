/**
 * Shopify write actions. These only run after the engine has an approved Approval row for the call
 * (the tools are `irreversible`, ARCHITECTURE §6.2), so they don't ask again here.
 */
import { db } from "@baseunicorn/core/db";
import { fromMinor, toMinor } from "@baseunicorn/core/money";
import { ShopifyCreateDiscountInput, ShopifyUpdatePriceInput } from "@baseunicorn/core/tools/ops";
import type { ActionCtx } from "../contract";
import type { Gql } from "./client";
import { SOURCE } from "./normalise";
import { CREATE_DISCOUNT_MUTATION, DISCOUNT_BY_CODE_QUERY, UPDATE_PRICE_MUTATION, VARIANT_PRICE_QUERY } from "./queries";
import { gqlFor } from "./sync";

type UserErrors = { userErrors: { field?: string[] | null; message: string }[] };
const check = (r: UserErrors) => {
  if (r.userErrors.length) throw new Error(`Shopify refused: ${r.userErrors.map((e) => e.message).join("; ")}`);
};

const findVariant = async (ctx: ActionCtx, variant: string) => {
  const v = await db().variant.findFirst({
    where: { brandId: ctx.brandId, source: SOURCE, OR: [{ sku: variant }, { id: variant }, { externalId: variant }, { externalId: `gid://shopify/ProductVariant/${variant}` }] },
    include: { product: true, brand: { select: { currency: true } } },
  });
  if (!v) throw new Error(`No Shopify variant matches "${variant}"`);
  return v;
};

/** Money strings compared in minor units, never as floats. */
const sameMoney = (shopify: string | null | undefined, want: number | null, currency: string) => (shopify == null ? want == null : want != null && toMinor(Number(shopify), currency) === toMinor(want, currency));

export async function updatePrice(ctx: ActionCtx, raw: unknown, gql: Gql = gqlFor(ctx, { write: true })) {
  const i = ShopifyUpdatePriceInput.parse(raw);
  const v = await findVariant(ctx, i.variant);
  const cur = v.brand.currency;
  const r = await gql<{ productVariantsBulkUpdate: UserErrors & { productVariants: { id: string; price: string }[] | null } }>(UPDATE_PRICE_MUTATION, {
    productId: v.product.externalId,
    variants: [{ id: v.externalId, price: i.price.toFixed(2), ...(i.compare_at_price !== undefined ? { compareAtPrice: i.compare_at_price == null ? null : i.compare_at_price.toFixed(2) } : {}) }],
  });
  check(r.productVariantsBulkUpdate);
  const newMinor = toMinor(i.price, cur);
  await db().variant.update({ where: { id: v.id }, data: { priceMinor: newMinor } });
  return { variant: v.sku || v.externalId, product: v.product.title, old_price: fromMinor(v.priceMinor, cur), new_price: i.price, currency: cur, done: true };
}

/** Read-back: Shopify's current price (and compare-at, when the change set it) equal what we asked for. */
export async function verifyPrice(ctx: ActionCtx, raw: unknown, _result?: unknown, gql: Gql = gqlFor(ctx)) {
  const i = ShopifyUpdatePriceInput.parse(raw);
  const v = await findVariant(ctx, i.variant);
  const r = await gql<{ productVariant: { id: string; price: string; compareAtPrice: string | null } | null }>(VARIANT_PRICE_QUERY, { id: v.externalId });
  const pv = r.productVariant;
  const cur = v.brand.currency;
  const applied = Boolean(pv && sameMoney(pv.price, i.price, cur) && (i.compare_at_price === undefined || sameMoney(pv.compareAtPrice, i.compare_at_price, cur)));
  return { applied, observed: pv };
}

/** Read-back: a discount with this code exists in Shopify. */
export async function verifyDiscount(ctx: ActionCtx, raw: unknown, _result?: unknown, gql: Gql = gqlFor(ctx)) {
  const i = ShopifyCreateDiscountInput.parse(raw);
  const r = await gql<{ codeDiscountNodeByCode: { id: string } | null }>(DISCOUNT_BY_CODE_QUERY, { code: i.code });
  return { applied: Boolean(r.codeDiscountNodeByCode), observed: r.codeDiscountNodeByCode };
}

export async function createDiscount(ctx: ActionCtx, raw: unknown, gql: Gql = gqlFor(ctx, { write: true })) {
  const i = ShopifyCreateDiscountInput.parse(raw);
  const discount = {
    title: i.title ?? i.code,
    code: i.code,
    startsAt: i.starts_at ?? ctx.now.toISOString(),
    ...(i.ends_at ? { endsAt: i.ends_at } : {}),
    context: { all: "ALL" },
    customerGets: { value: i.percent != null ? { percentage: i.percent / 100 } : { discountAmount: { amount: i.amount!.toFixed(2), appliesOnEachItem: false } }, items: { all: true } },
    appliesOncePerCustomer: i.once_per_customer,
    ...(i.usage_limit ? { usageLimit: i.usage_limit } : {}),
    ...(i.minimum_subtotal ? { minimumRequirement: { subtotal: { greaterThanOrEqualToSubtotal: i.minimum_subtotal.toFixed(2) } } } : {}),
  };
  const r = await gql<{ discountCodeBasicCreate: UserErrors & { codeDiscountNode: { id: string } | null } }>(CREATE_DISCOUNT_MUTATION, { discount });
  check(r.discountCodeBasicCreate);
  return { code: i.code, shopify_id: r.discountCodeBasicCreate.codeDiscountNode?.id, done: true };
}
