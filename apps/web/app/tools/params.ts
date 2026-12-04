/** Pull simple string prefill values (?name=…&country=…) from a page's searchParams. */
export async function prefill(searchParams: Promise<Record<string, string | string[] | undefined>>) {
  const sp = await searchParams;
  const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string).slice(0, 280) : undefined);
  return { name: one("name"), idea: one("idea"), url: one("url"), country: one("country"), category: one("category") };
}
export type SP = { searchParams: Promise<Record<string, string | string[] | undefined>> };
