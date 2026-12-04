/**
 * Tools that agents already name in company/ but that are not built yet. content:check accepts these names
 * (and lists who uses them) so content can be written ahead of code; the engine simply doesn't offer a tool
 * that isn't in the registry. When a tool is built, delete it here: content:check fails if a name is in both.
 * Risk levels are the intended ones (ARCHITECTURE §6.2, §6.6); the real definition decides.
 */
import type { Risk } from "./define";

export type PlannedTool = { name: string; phase: string; risk: Risk; does: string };

export const PLANNED_TOOLS: readonly PlannedTool[] = [];

export const PLANNED_TOOL_NAMES = new Set(PLANNED_TOOLS.map((t) => t.name));
