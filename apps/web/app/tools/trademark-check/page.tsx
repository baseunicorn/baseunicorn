import type { Metadata } from "next";
import { NameToolForm } from "@/components/free/forms";
import { ToolPage } from "@/components/free/tool-page";
import { prefill, type SP } from "../params";

export const metadata: Metadata = {
  title: "Free trademark knockout search for brand names",
  description: "Screen a brand name against known brands in your category and get direct links to IP India, USPTO, EUIPO and the WIPO Global Brand Database. Knockout search, not legal clearance.",
  alternates: { canonical: "/tools/trademark-check" },
};

export default async function Page(props: SP) {
  const p = await prefill(props.searchParams);
  return (
    <ToolPage
      current="/tools/trademark-check"
      hero={{ kicker: "Free tool · Trademarks", title: "Spot an obvious trademark clash", grey: "before you spend on the name.", sub: "Clashes with known brands, the classes to search, and the registries to search them in, for the country you sell in." }}
      form={<NameToolForm kind="trademark" initial={p} />}
      how={["We compare your name with well-known brands in your category: spelling, sound and containment.", "We list the Nice classes for your category.", "We link your home registry first, then IP India, USPTO, EUIPO and WIPO.", "Knockout search, not legal clearance: get a full search from a trademark attorney before you file."]}
      faq={[
        { q: "Is this legal advice?", a: "No. It's a first screen to catch obvious clashes early and cheaply. A trademark attorney does the full clearance search." },
        { q: "Why check other countries?", a: "If you plan to sell on Amazon US or ship abroad, a clash there can block your listing. WIPO's Global Brand Database covers international filings and many national offices." },
      ]}
    />
  );
}
