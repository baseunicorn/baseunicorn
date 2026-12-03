/**
 * @baseunicorn/shared — Zod schemas and the deterministic compliance core, shared with web/.
 * Source of truth lives in web/lib so the web app deploys on its own; this package re-exports it.
 */
export * from "../../../web/lib/schemas";
export { checkLabel, checkClaims, requiredLicences, listPacks, resolvePacks, setPacks, DISCLAIMER, PACKS } from "../../../web/lib/compliance";
export { loadPacksFromDisk, repoRoot } from "./packs";
export { serve, text, json } from "./serve";
