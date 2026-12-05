import type { Metadata } from "next";
import { NamesForm } from "@/components/free/forms";
import { ToolPage } from "@/components/free/tool-page";
import { prefill, type SP } from "../params";

export const metadata: Metadata = {
  title: "Free brand name generator for consumer products",
  description: "Get 12 original brand names for your product in seconds. Screened for claim words, length, pronunciation and clashes with known brands. Then check domains and trademarks free.",
  alternates: { canonical: "/tools/brand-name-generator" },
};

export default async function Page(props: SP) {
  const p = await prefill(props.searchParams);
  return (
    <ToolPage
      current="/tools/brand-name-generator"
      hero={{ kicker: "Free tool · Brand names", title: "Twelve names for your product,", grey: "screened before you fall for one.", sub: "Describe your product in a line. Get 12 names you can say out loud, with no claim words and no obvious clashes." }}
      form={<NamesForm initial={p} />}
      how={["We pull the key words from your product line and category.", "We make coined, compound and two-word names (plus AI ideas when available).", "Every name is screened: 4-14 letters, easy to say, no health or 'best' claims, not too close to a known brand.", "Pick one and check its domain, trademark and colours in one click."]}
      faq={[
        { q: "Are these names free to use?", a: "Yes, they're yours to use. But a name is only safe once you've checked the trademark registry and bought the domain. Use the free domain and trademark checks on each result." },
        { q: "Why did you remove some names?", a: "We drop names with claim words (cure, doctor, organic, best, pure), names that are hard to say, and names too close to brands already selling in your category. Regulators and marketplaces reject claim words in brand names." },
        { q: "What makes a good consumer brand name?", a: "Short (two or three syllables), easy to spell after hearing it once, not a plain description of the product, and available as a .com or your country domain. Coined words are the easiest to trademark." },
        { q: "Do I need to sign up?", a: "No. Every result gets a link you can share. Save it with your email if you want to come back to it." },
      ]}
    />
  );
}
