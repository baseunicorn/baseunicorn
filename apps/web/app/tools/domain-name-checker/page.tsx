import type { Metadata } from "next";
import { NameToolForm } from "@/components/free/forms";
import { ToolPage } from "@/components/free/tool-page";
import { prefill, type SP } from "../params";

export const metadata: Metadata = {
  title: "Domain name checker for your brand (.com, .in and more)",
  description: "Check if your brand's .com, country domain (.in, .co.uk, .com.au…) and two alternates are free, straight from the registries' RDAP data. Free, no login.",
  alternates: { canonical: "/tools/domain-name-checker" },
};

export default async function Page(props: SP) {
  const p = await prefill(props.searchParams);
  return (
    <ToolPage
      current="/tools/domain-name-checker"
      hero={{ kicker: "Free tool · Domains", title: "Is your .com free?", grey: "Ask the registries directly.", sub: "Is your .com free? Your country domain? We ask the registries directly and show you in a few seconds." }}
      form={<NameToolForm kind="domain" initial={p} />}
      how={["We turn the brand name into a domain (spaces and symbols removed).", "We check .com, your country's domain and two alternates (get<name>.com and .shop).", "Each lookup goes to the registry over RDAP, the official replacement for WHOIS.", "Registries without RDAP (like .de) show \"check by hand\" with a link."]}
      faq={[
        { q: "Is 'available' a guarantee?", a: "It means the registry has no record right now. Domains get registered every minute, so buy it from any registrar as soon as you decide." },
        { q: "Why does one domain say 'check by hand'?", a: "Some country registries don't offer RDAP yet, or were slow to answer. We'd rather say we don't know than guess. Use the Verify link." },
        { q: "Do I need the .com?", a: "Not always. In India a .in works well for a D2C brand, and get<name>.com is a common fallback. What matters most is that the name is yours to trademark." },
      ]}
    />
  );
}
