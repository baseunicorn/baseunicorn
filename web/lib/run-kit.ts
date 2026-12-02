import { generateKit } from "./kit/generate";
import type { KitSection } from "./schemas";
import { saveSections, type StoredKit } from "./store";

/** Generate a kit, persisting each section as it lands. Used by the worker and the inline stream route. */
export async function runKit(kit: StoredKit, onSection?: (s: KitSection) => void) {
  const sections: KitSection[] = [];
  try {
    for await (const s of generateKit(kit.input)) {
      sections.push(s);
      onSection?.(s);
      await saveSections(kit.id, sections);
    }
    await saveSections(kit.id, sections, "complete");
  } catch (err) {
    await saveSections(kit.id, sections, "failed", err instanceof Error ? err.message : String(err));
    throw err;
  }
  return sections;
}
