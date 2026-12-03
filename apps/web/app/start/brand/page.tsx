import type { Metadata } from "next";
import { BrandForm } from "@/components/brand-form";
import { PageHero, Shell } from "@/components/page-shell";

export const metadata: Metadata = { title: "Audit your brand" };

export default function BrandPage() {
  return (
    <Shell>
      <PageHero lead="Audit Your Brand" hl="In A Minute" sub="Paste your store link or a label photo. We check your label against the rules, your margins, failed deliveries and your listings, then build a full brand kit around what you already sell." />
      <div className="wrap max-w-[960px] pb-24 pt-6">
        <div className="border border-line bg-white p-5 sm:p-8"><BrandForm /></div>
      </div>
    </Shell>
  );
}
