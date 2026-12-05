import type { Metadata } from "next";
import { AuditForm } from "@/components/free/forms";
import { ToolPage } from "@/components/free/tool-page";
import { prefill, type SP } from "../tools/params";

export const metadata: Metadata = {
  title: "Free store audit for Shopify and Amazon sellers",
  description: "Paste your Shopify store or Amazon listing. In under a minute, see listing quality, a margin estimate, label rule gaps (where we have a pack), returns and RTO risk, and growth gaps, with a fix for each.",
  alternates: { canonical: "/audit" },
};

export default async function Page(props: SP) {
  const p = await prefill(props.searchParams);
  return (
    <ToolPage
      current="/audit"
      hero={{ kicker: "Free · For brands already selling", title: "Audit your store in a minute.", grey: "A fix for every gap.", sub: "Listing quality, margin, label rules, returns risk and growth gaps. One minute, a fix for every finding." }}
      form={<AuditForm initial={p} />}
      how={["Shopify: we read your public product feed and home page, only where your robots.txt allows.", "Amazon: paste your listing details. We never fetch Amazon pages.", "We run fixed rules for listings, margin (with your category's cost assumptions), label declarations, returns/RTO and growth.", "An AI operator summarises the three fixes worth doing first."]}
      faq={[
        { q: "What do you read from my store?", a: "Your robots.txt, the public /products.json feed Shopify publishes, and your home page. That's it: no logins, no checkout, no customer data. We keep only the audit result." },
        { q: "Why can't you read my Amazon page?", a: "Amazon's terms don't allow automated reading of its pages, so we don't. Copy your title, bullets, price, rating and review count from the listing and we'll audit those." },
        { q: "How accurate is the margin estimate?", a: "It's an estimate from your prices and typical costs for your category (product, packaging, fees, shipping, returns, ads). Connect your store and the agents use your real numbers." },
        { q: "Are the label findings legal advice?", a: "No. Where we have a rules pack (India × food and supplements today), we check the declarations an online listing should show, with the source for each rule. Rules marked unverified need a consultant's check." },
      ]}
    />
  );
}
