import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { PageHero, SiteShell } from "@/components/page-shell";

export default function NotFound() {
  return (
    <SiteShell>
      <PageHero kicker="404" title="Nothing here." grey="The link may be off." sub="It may be mistyped, or the kit was made on another deployment.">
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/" className="btn btn-lg btn-signal">Go to the home page <ArrowRight aria-hidden className="size-4" /></Link>
          <Link href="/start" className="btn btn-lg btn-ghost-dark">Make a new brand kit</Link>
        </div>
      </PageHero>
      <div className="h-16 sm:h-24" />
    </SiteShell>
  );
}
