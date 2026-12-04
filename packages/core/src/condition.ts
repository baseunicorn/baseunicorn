/**
 * Trigger conditions, e.g. "days_cover < 14" or "amountMinor > 500000 and channel == \"cod\"".
 * Comparisons joined by "and"; fields are dotted paths into the event payload. No eval, no functions.
 */
const PART = /^\s*([A-Za-z_][\w.]*)\s*(<=|>=|==|!=|<|>)\s*(.+?)\s*$/;
type Op = "<" | "<=" | ">" | ">=" | "==" | "!=";
type Cmp = { field: string; op: Op; value: string | number | boolean };

export function parseCondition(expr: string): Cmp[] {
  return expr.split(/\s+and\s+/i).map((part) => {
    const m = part.match(PART);
    if (!m) throw new Error(`Invalid condition "${part}"`);
    const raw = m[3];
    const value = /^-?\d+(\.\d+)?$/.test(raw) ? Number(raw) : /^"(.*)"$/.test(raw) ? raw.slice(1, -1) : raw === "true" ? true : raw === "false" ? false : (() => { throw new Error(`Invalid value "${raw}" in condition`); })();
    return { field: m[1], op: m[2] as Op, value };
  });
}

const get = (obj: unknown, path: string) => path.split(".").reduce<unknown>((o, k) => (o && typeof o === "object" ? (o as Record<string, unknown>)[k] : undefined), obj);

export function matches(condition: unknown, payload: unknown): boolean {
  const expr = (condition as { expr?: unknown } | null)?.expr;
  if (typeof expr !== "string" || !expr.trim()) return true;
  let parts: Cmp[];
  try {
    parts = parseCondition(expr);
  } catch (e) {
    console.error(`[engine] ${(e as Error).message}`);
    return false;
  }
  return parts.every(({ field, op, value }) => {
    const v = get(payload, field);
    if (v === undefined || v === null) return false;
    switch (op) {
      case "==": return v === value;
      case "!=": return v !== value;
      default: {
        if (typeof v !== "number" || typeof value !== "number") return false;
        return op === "<" ? v < value : op === "<=" ? v <= value : op === ">" ? v > value : v >= value;
      }
    }
  });
}

/** "Reorder check for {{variant}}" → "Reorder check for WPI-1KG". Unknown keys stay as-is. */
export const render = (template: string, data: unknown) => template.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (m, k) => { const v = get(data, k); return v === undefined || v === null ? m : String(v); });
