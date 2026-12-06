import { FaqDark } from "./home/faq-dark";

type Item = { q: string; a: React.ReactNode };

/** Questions block, laid out like the home page's: title on the left, one-open-at-a-time list on the right. */
export function Faq({ title = "Questions", items }: { title?: string; items: Item[] | [string, string][] }) {
  const list: Item[] = items.map((x) => (Array.isArray(x) ? { q: x[0], a: x[1] } : x));
  return (
    <div className="grid gap-8 lg:grid-cols-12 lg:gap-10">
      <h2 className="display text-[30px] text-fg sm:text-[40px] lg:col-span-4">{title}</h2>
      <div className="lg:col-span-8"><FaqDark items={list} /></div>
    </div>
  );
}
