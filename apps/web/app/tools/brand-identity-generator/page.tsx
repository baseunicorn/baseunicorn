import type { Metadata } from "next";
import { NameToolForm } from "@/components/free/forms";
import { ToolPage } from "@/components/free/tool-page";
import { prefill, type SP } from "../params";

export const metadata: Metadata = {
  title: "Free brand identity generator: colours, fonts, wordmark",
  description: "Get accessible colour palettes (contrast-checked to WCAG AA), free commercial font pairs, an SVG/PNG wordmark and monogram, and a one-page brand sheet for your brand. No AI images, no login.",
  alternates: { canonical: "/tools/brand-identity-generator" },
};

export default async function Page(props: SP) {
  const p = await prefill(props.searchParams);
  return (
    <ToolPage
      current="/tools/brand-identity-generator"
      hero={{ kicker: "Free tool · Brand identity", title: "Colours, fonts and a wordmark", grey: "you can use today.", sub: "Colours that pass accessibility checks, fonts you can use commercially for free, and a wordmark you can download today." }}
      form={<NameToolForm kind="identity" initial={p} />}
      how={["Your category sets a mood (fresh and clinical, warm and appetising, soft and premium…).", "We pick three palettes for that mood, each checked to 4.5:1 contrast for text and buttons.", "We pair three free fonts (SIL Open Font Licence) that suit the mood.", "Switch palette and font, then download the wordmark, monogram and brand sheet."]}
      faq={[
        { q: "Can I use these fonts commercially?", a: "Yes. Every font is under the SIL Open Font Licence 1.1 on Google Fonts: free for packaging, websites and ads. You can't sell the font file itself." },
        { q: "What does 4.5:1 contrast mean?", a: "It's the WCAG AA minimum for normal text. Text on your background, white text on your main colour, and text on your accent colour all meet it, so your pack and site stay readable." },
        { q: "Is this a logo?", a: "It's a clean wordmark and monogram you can use from day one. When you're ready for a designed logo, the brand sheet is a good brief for a designer." },
      ]}
    />
  );
}
