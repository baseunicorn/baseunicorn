/** Every built-in tool, in one registry. Agents get registry ∩ agent.tools (+ the work tools) ∩ plan. */
import { BRAND_TOOLS, SUPPLIER_TOOLS } from "./brand";
import { COMPLIANCE_TOOLS } from "./compliance";
import { OPS_TOOLS } from "./ops";
import { PRICING_TOOLS } from "./pricing";
import { makeRegistry, type AnyTool } from "./define";
import { WORK_TOOLS } from "./work";

export * from "./define";
export { WORK_TOOLS } from "./work";

export const BUILTIN_TOOLS: AnyTool[] = [...WORK_TOOLS, ...COMPLIANCE_TOOLS, ...SUPPLIER_TOOLS, ...BRAND_TOOLS, ...OPS_TOOLS, ...PRICING_TOOLS];
export const registry = makeRegistry(BUILTIN_TOOLS);
export const WORK_TOOL_NAMES = new Set(WORK_TOOLS.map((t) => t.name));

/** Tools an agent may call: work tools + the ones listed on the agent, filtered by the plan when billing applies. */
export function toolsFor(agent: { tools: string[] }, reg = registry, allowed: (name: string) => boolean = () => true): AnyTool[] {
  const names = new Set([...WORK_TOOL_NAMES, ...agent.tools]);
  return [...reg.values()].filter((t) => names.has(t.name) && (WORK_TOOL_NAMES.has(t.name) || allowed(t.name)));
}

/** Tools packages/mcp may export: never irreversible, never task-bound. */
export const mcpTools = (reg = registry) => [...reg.values()].filter((t) => t.risk !== "irreversible" && t.mcp !== false);
