import type { Metadata } from "next";
import { NameToolForm } from "@/components/free/forms";
import { ToolPage } from "@/components/free/tool-page";
import { prefill, type SP } from "../params";

export const metadata: Metadata = {
  title: "Free trademark check India: brand name knockout search",
  description: "Check if your brand name clashes with known Indian brands in your category, with the right Nice classes and direct links to the IP India public search, USPTO, EUIPO and WIPO. Knockout search, not legal clearance.",
  alternates: { canonical: "/tools/trademark-check-india" },
};

export default async function Page(props: SP) {
  const p = await prefill(props.searchParams);
  return (
    <ToolPage
      current="/tools/trademark-check-india"
      hero={{ kicker: "Free tool · India", title: "Check your brand name", grey: "before you print the pack.", sub: "A quick knockout search before you spend on packaging: clashes with known brands, the classes to search, and where to search them." }}
      form={<NameToolForm kind="trademark" initial={p} fixedCountry="IN" />}
      how={["We compare your name with well-known brands in your category: spelling, sound and containment.", "We tell you which Nice classes to search for your category.", "We link the IP India public search (and USPTO, EUIPO, WIPO) with exactly what to type.", "Knockout search, not legal clearance: a trademark attorney does the full search before you file."]}
      faq={[
        { q: "Is this a legal trademark search?", a: "No. It's a knockout search: a fast first screen to drop names that obviously clash. Before you file or print, get a full clearance search from a trademark attorney." },
        { q: "Which class should I file in?", a: "It depends on the product. Supplements are usually class 5 (29/30 for food formats), cosmetics class 3, clothing class 25. The result shows the classes for your category." },
        { q: "How do I search IP India myself?", a: "Open the IP India public search, choose Wordmark, type your name, pick the class, and run it with both 'Contains' and 'Phonetic' matching. Check marks that are registered, objected and opposed." },
        { q: "What does it cost to file a trademark in India?", a: "The government fee is charged per class and is lower for individuals, startups and small enterprises. Check the current fee schedule on the IP India website before filing; attorney fees are extra." },
      ]}
    />
  );
}
