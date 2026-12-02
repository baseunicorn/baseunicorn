import { CLONE_COMMAND, IMPORT_COMMAND, QUICKSTART_COMMAND, hireCommand } from "./commands";
import company from "./generated/company.json";

export const SITE = {
  name: "Mogul OS",
  tagline: "You be the mogul. We'll run the rest.",
  description:
    "The open-source operating system a consumer brand runs on. Every department is an AI agent team — you approve, they execute. Any product, any country.",
  repo: "vr24242/mogulos",
  repoUrl: "https://github.com/vr24242/mogulos",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000"),
  cloneCommand: CLONE_COMMAND,
  importCommand: IMPORT_COMMAND,
  quickstart: QUICKSTART_COMMAND,
  hireCommand,
};

export const COUNTS = company.counts as { teams: number; agents: number; skills: number; skillStatus: Record<string, number> };

/** GitHub star count, cached for an hour. Returns null if the API is unavailable. */
export async function githubStars(): Promise<number | null> {
  try {
    const res = await fetch(`https://api.github.com/repos/${SITE.repo}`, { next: { revalidate: 3600 }, headers: { accept: "application/vnd.github+json" } });
    if (!res.ok) return null;
    const j = (await res.json()) as { stargazers_count?: number };
    return j.stargazers_count ?? null;
  } catch {
    return null;
  }
}
