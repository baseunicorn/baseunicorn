/** One entry point for the four free tools. Measures latency and cost for every use. */
import { anthropicCall, type StructuredCall } from "./model";
import { runIdentity } from "./identity";
import { runNames } from "./names";
import { memoryCache, runDomain, type Cache, type Fetcher } from "./rdap";
import { DomainInput, IdentityInput, NamesInput, TrademarkInput, type ToolMeta } from "./schemas";
import { runTrademark } from "./trademark";

export * from "./schemas";

export type FreeDeps = { call?: StructuredCall | null; fetcher?: Fetcher; cache?: Cache };
export type FreeResult = { input: unknown; output: unknown; meta: ToolMeta };

const ENGINE = { modelCalls: 0, inputTokens: 0, outputTokens: 0, costMicroUsd: 0, source: "engine" as const };
const sharedCache = memoryCache();

export const FREE_INPUTS = { names: NamesInput, domain: DomainInput, trademark: TrademarkInput, identity: IdentityInput } as const;
export type FreeKind = keyof typeof FREE_INPUTS;

/** Validate and run one free tool. Throws a ZodError on bad input. `call: null` forces the no-model path. */
export async function runFreeTool(kind: FreeKind, raw: unknown, deps: FreeDeps = {}): Promise<FreeResult> {
  const t0 = performance.now();
  const ms = () => Math.round(performance.now() - t0);
  switch (kind) {
    case "names": {
      const input = NamesInput.parse(raw);
      const { output, meta } = await runNames(input, deps.call === null ? undefined : (deps.call ?? anthropicCall));
      return { input, output, meta: { ...meta, ms: ms() } };
    }
    case "domain": {
      const input = DomainInput.parse(raw);
      const output = await runDomain(input, { fetcher: deps.fetcher, cache: deps.cache ?? sharedCache });
      return { input, output, meta: { ...ENGINE, ms: ms() } };
    }
    case "trademark": {
      const input = TrademarkInput.parse(raw);
      return { input, output: runTrademark(input), meta: { ...ENGINE, ms: ms() } };
    }
    case "identity": {
      const input = IdentityInput.parse(raw);
      return { input, output: runIdentity(input), meta: { ...ENGINE, ms: ms() } };
    }
  }
}
