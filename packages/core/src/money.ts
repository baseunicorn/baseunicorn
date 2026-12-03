/** Money is stored as integer minor units (paise, cents) with the currency on the Brand. */
import { z } from "zod";

export const MinorUnits = z.number().int();
export type MinorUnits = z.infer<typeof MinorUnits>;

/** Currencies with no minor unit (ISO 4217 exponent 0). Everything else we support uses 2. */
const ZERO_DECIMAL = new Set(["JPY", "KRW", "VND", "CLP", "ISK", "UGX"]);
export const minorExponent = (currency: string) => (ZERO_DECIMAL.has(currency.toUpperCase()) ? 0 : 2);

export const toMinor = (major: number, currency: string) => Math.round(major * 10 ** minorExponent(currency));
export const fromMinor = (minor: number, currency: string) => minor / 10 ** minorExponent(currency);

export function formatMinor(minor: number, currency: string, locale = currency === "INR" ? "en-IN" : "en-US") {
  return new Intl.NumberFormat(locale, { style: "currency", currency, maximumFractionDigits: minorExponent(currency) }).format(fromMinor(minor, currency));
}
