import Link from "next/link";
import { PageHero, Shell } from "@/components/page-shell";

export default function NotFound() {
  return (
    <Shell>
      <PageHero lead="Nothing On" hl="File Here" sub="The link may be mistyped, or the kit was made on another deployment.">
        <Link href="/start" className="btn btn-white mt-8">Make a new brand kit</Link>
      </PageHero>
      <div className="h-24" />
    </Shell>
  );
}
